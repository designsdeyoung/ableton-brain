"""Standalone test server — validates WebSocket protocol without Ableton.

Run:  python test_server.py
Then: wscat -c ws://localhost:39050
Send: {"action":"ping","params":{}}
"""

import asyncio
import json
import logging

try:
    import websockets
    from websockets.server import serve
except ImportError:
    raise SystemExit("Install websockets first: pip install websockets")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

WS_PORT = 39050

MOCK_SESSION = {
    "tempo": 120.0,
    "numerator": 4,
    "denominator": 4,
    "is_playing": False,
    "tracks": [
        {"index": 0, "name": "Track 1", "is_midi": True, "muted": False, "soloed": False, "clips": []},
    ],
}


async def handle_client(websocket):
    logger.info("Client connected from %s", websocket.remote_address)
    async for raw in websocket:
        logger.info("← %s", raw)
        try:
            msg = json.loads(raw)
        except json.JSONDecodeError as exc:
            response = {"success": False, "action": "unknown", "error": str(exc)}
            await websocket.send(json.dumps(response))
            continue

        action = msg.get("action", "")
        params = msg.get("params", {})

        # Simple mock handlers
        if action == "ping":
            response = {"success": True, "action": "ping", "result": {"pong": True}}
        elif action == "get_session_info":
            response = {"success": True, "action": "get_session_info", "result": MOCK_SESSION}
        elif action == "set_tempo":
            MOCK_SESSION["tempo"] = params.get("bpm", 120.0)
            response = {"success": True, "action": "set_tempo", "result": {"bpm": MOCK_SESSION["tempo"]}}
        else:
            response = {"success": True, "action": action, "result": {"mock": True, "params": params}}

        logger.info("→ %s", json.dumps(response))
        await websocket.send(json.dumps(response))


async def main():
    logger.info("AbletonBrain test server starting on ws://localhost:%d", WS_PORT)
    async with serve(handle_client, "localhost", WS_PORT):
        logger.info("Ready. Connect with: wscat -c ws://localhost:%d", WS_PORT)
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
