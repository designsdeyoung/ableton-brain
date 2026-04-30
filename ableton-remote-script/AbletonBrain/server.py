import asyncio
import json
import logging
import threading

try:
    import websockets
    from websockets.server import serve
    HAS_WEBSOCKETS = True
except ImportError:
    HAS_WEBSOCKETS = False

try:
    from _Framework.ControlSurface import ControlSurface
    IN_ABLETON = True
except ImportError:
    # Allow standalone testing outside Ableton
    class ControlSurface:
        def __init__(self, c_instance=None):
            self.c_instance = c_instance

        def song(self):
            return None

        def disconnect(self):
            pass

        def log_message(self, msg):
            logging.info(msg)

    IN_ABLETON = False

from .handlers import ActionHandlers

logger = logging.getLogger(__name__)
WS_PORT = 39050


class AbletonBrainServer(ControlSurface):
    def __init__(self, c_instance=None):
        super().__init__(c_instance)
        self._song = self.song() if IN_ABLETON else None
        self._handlers = ActionHandlers(self._song, self)
        self._loop = None
        self._server = None
        self._pending_calls = []
        self._lock = threading.Lock()

        if not HAS_WEBSOCKETS:
            self.log_message("AbletonBrain: 'websockets' package not found. Run: pip install websockets")
            return

        self._thread = threading.Thread(target=self._run_event_loop, daemon=True, name="AbletonBrain-WS")
        self._thread.start()
        self.log_message(f"AbletonBrain: WebSocket server started on ws://localhost:{WS_PORT}")

    # ------------------------------------------------------------------
    # Event loop + server lifecycle
    # ------------------------------------------------------------------

    def _run_event_loop(self):
        self._loop = asyncio.new_event_loop()
        asyncio.set_event_loop(self._loop)
        self._loop.run_until_complete(self._serve())

    async def _serve(self):
        async with serve(self._handle_client, "localhost", WS_PORT):
            self.log_message(f"AbletonBrain: listening on ws://localhost:{WS_PORT}")
            await asyncio.Future()  # run forever

    async def _handle_client(self, websocket):
        self.log_message("AbletonBrain: client connected")
        try:
            async for raw in websocket:
                response = await self._dispatch(raw)
                await websocket.send(json.dumps(response))
        except Exception as exc:
            self.log_message(f"AbletonBrain: client error — {exc}")
        finally:
            self.log_message("AbletonBrain: client disconnected")

    # ------------------------------------------------------------------
    # Dispatch incoming action → handler (thread-safe Live API access)
    # ------------------------------------------------------------------

    async def _dispatch(self, raw: str) -> dict:
        try:
            msg = json.loads(raw)
        except json.JSONDecodeError as exc:
            return {"success": False, "action": "unknown", "error": f"Invalid JSON: {exc}"}

        action = msg.get("action", "")
        params = msg.get("params", {})

        loop = asyncio.get_event_loop()
        future = loop.create_future()

        # Schedule the Live API call on Ableton's main thread
        if IN_ABLETON:
            self.schedule_message(0, lambda: self._run_handler_on_main(action, params, future, loop))
        else:
            # Standalone test mode — call handler directly
            self._run_handler_on_main(action, params, future, loop)

        return await future

    def _run_handler_on_main(self, action: str, params: dict, future, loop):
        try:
            result = self._handlers.dispatch(action, params)
            loop.call_soon_threadsafe(future.set_result, result)
        except Exception as exc:
            err = {"success": False, "action": action, "error": str(exc)}
            loop.call_soon_threadsafe(future.set_result, err)

    # ------------------------------------------------------------------
    # Cleanup
    # ------------------------------------------------------------------

    def disconnect(self):
        if self._loop and self._loop.is_running():
            self._loop.call_soon_threadsafe(self._loop.stop)
        super().disconnect()
        self.log_message("AbletonBrain: disconnected")
