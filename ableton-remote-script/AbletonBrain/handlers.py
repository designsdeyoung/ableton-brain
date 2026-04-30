"""Maps action type strings to Ableton Live Object Model calls."""

import logging

logger = logging.getLogger(__name__)


def _ok(action: str, result: dict = None) -> dict:
    return {"success": True, "action": action, "result": result or {}}


def _err(action: str, msg: str) -> dict:
    return {"success": False, "action": action, "error": msg}


class ActionHandlers:
    def __init__(self, song, surface):
        self._song = song
        self._surface = surface

    # ------------------------------------------------------------------
    # Router
    # ------------------------------------------------------------------

    def dispatch(self, action: str, params: dict) -> dict:
        handler = getattr(self, f"_handle_{action}", None)
        if handler is None:
            return _err(action, f"Unknown action: {action}")
        try:
            return handler(params)
        except Exception as exc:
            logger.exception("Handler error for %s", action)
            return _err(action, str(exc))

    # ------------------------------------------------------------------
    # Track actions
    # ------------------------------------------------------------------

    def _handle_create_midi_track(self, p: dict) -> dict:
        index = p.get("index", -1)
        self._song.create_midi_track(index)
        tracks = self._song.tracks
        new_idx = len(tracks) - 1 if index == -1 else index
        track = tracks[new_idx]
        name = p.get("name")
        if name:
            track.name = name
        return _ok("create_midi_track", {"track_index": new_idx, "name": track.name})

    def _handle_create_audio_track(self, p: dict) -> dict:
        index = p.get("index", -1)
        self._song.create_audio_track(index)
        tracks = self._song.tracks
        new_idx = len(tracks) - 1 if index == -1 else index
        track = tracks[new_idx]
        name = p.get("name")
        if name:
            track.name = name
        return _ok("create_audio_track", {"track_index": new_idx, "name": track.name})

    def _handle_set_track_name(self, p: dict) -> dict:
        track = self._get_track(p)
        track.name = p["name"]
        return _ok("set_track_name", {"track_index": p["track_index"], "name": track.name})

    def _handle_set_track_volume(self, p: dict) -> dict:
        track = self._get_track(p)
        vol = float(p["volume"])
        if not 0.0 <= vol <= 1.0:
            return _err("set_track_volume", "Volume must be 0.0–1.0")
        track.mixer_device.volume.value = vol
        return _ok("set_track_volume", {"volume": vol})

    def _handle_set_track_pan(self, p: dict) -> dict:
        track = self._get_track(p)
        pan = float(p["pan"])
        if not -1.0 <= pan <= 1.0:
            return _err("set_track_pan", "Pan must be -1.0 to 1.0")
        track.mixer_device.panning.value = pan
        return _ok("set_track_pan", {"pan": pan})

    def _handle_mute_track(self, p: dict) -> dict:
        track = self._get_track(p)
        track.mute = True
        return _ok("mute_track", {"track_index": p["track_index"]})

    def _handle_unmute_track(self, p: dict) -> dict:
        track = self._get_track(p)
        track.mute = False
        return _ok("unmute_track", {"track_index": p["track_index"]})

    def _handle_solo_track(self, p: dict) -> dict:
        track = self._get_track(p)
        track.solo = True
        return _ok("solo_track", {"track_index": p["track_index"]})

    def _handle_unsolo_track(self, p: dict) -> dict:
        track = self._get_track(p)
        track.solo = False
        return _ok("unsolo_track", {"track_index": p["track_index"]})

    def _handle_arm_track(self, p: dict) -> dict:
        track = self._get_track(p)
        if not track.can_be_armed:
            return _err("arm_track", "Track cannot be armed")
        track.arm = True
        return _ok("arm_track", {"track_index": p["track_index"]})

    def _handle_disarm_track(self, p: dict) -> dict:
        track = self._get_track(p)
        track.arm = False
        return _ok("disarm_track", {"track_index": p["track_index"]})

    def _handle_delete_track(self, p: dict) -> dict:
        idx = p["track_index"]
        self._song.delete_track(idx)
        return _ok("delete_track", {"track_index": idx})

    # ------------------------------------------------------------------
    # Clip actions
    # ------------------------------------------------------------------

    def _handle_create_clip(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        length = float(p.get("length", 4))  # bars → beats (4/4)
        clip_slot = track.clip_slots[slot_idx]
        if clip_slot.has_clip:
            clip_slot.delete_clip()
        clip_slot.create_clip(length)
        name = p.get("name")
        if name:
            clip_slot.clip.name = name
        return _ok("create_clip", {"track_index": p["track_index"], "slot_index": slot_idx})

    def _handle_add_notes(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        clip = track.clip_slots[slot_idx].clip
        if clip is None:
            return _err("add_notes", "No clip at track/slot")
        notes = p.get("notes", [])
        # Live API: clip.set_notes accepts tuples (pitch, time, duration, velocity, muted)
        note_tuples = tuple(
            (int(n["pitch"]), float(n["start"]), float(n["duration"]), int(n.get("velocity", 90)), False)
            for n in notes
        )
        clip.set_notes(note_tuples)
        clip.fire()
        return _ok("add_notes", {"count": len(notes)})

    def _handle_clear_clip(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        clip = track.clip_slots[slot_idx].clip
        if clip is None:
            return _err("clear_clip", "No clip at track/slot")
        clip.remove_notes(0, 0, clip.length, 127)
        return _ok("clear_clip")

    def _handle_set_clip_name(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        clip = track.clip_slots[slot_idx].clip
        if clip is None:
            return _err("set_clip_name", "No clip at track/slot")
        clip.name = p["name"]
        return _ok("set_clip_name", {"name": clip.name})

    def _handle_set_clip_loop_start(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        clip = track.clip_slots[slot_idx].clip
        if clip is None:
            return _err("set_clip_loop_start", "No clip")
        clip.loop_start = float(p["loop_start"])
        return _ok("set_clip_loop_start")

    def _handle_set_clip_loop_end(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        clip = track.clip_slots[slot_idx].clip
        if clip is None:
            return _err("set_clip_loop_end", "No clip")
        clip.loop_end = float(p["loop_end"])
        return _ok("set_clip_loop_end")

    def _handle_duplicate_clip(self, p: dict) -> dict:
        track_idx = p["track_index"]
        slot_idx = p.get("slot_index", 0)
        dest_slot = p.get("dest_slot_index", slot_idx + 1)
        track = self._song.tracks[track_idx]
        src_clip = track.clip_slots[slot_idx].clip
        if src_clip is None:
            return _err("duplicate_clip", "No clip at source slot")
        self._song.duplicate_scene(slot_idx)
        return _ok("duplicate_clip", {"source_slot": slot_idx, "dest_slot": dest_slot})

    # ------------------------------------------------------------------
    # Device / Instrument actions
    # ------------------------------------------------------------------

    def _handle_load_instrument(self, p: dict) -> dict:
        track = self._get_track(p)
        name = p.get("name", "")
        self._load_device_by_name(track, name, instrument=True)
        return _ok("load_instrument", {"name": name})

    def _handle_load_effect(self, p: dict) -> dict:
        track = self._get_track(p)
        name = p.get("name", "")
        self._load_device_by_name(track, name, instrument=False)
        return _ok("load_effect", {"name": name})

    def _handle_set_device_param(self, p: dict) -> dict:
        track = self._get_track(p)
        device_index = p.get("device_index", 0)
        param_name = p.get("param_name", "")
        value = float(p.get("value", 0))
        if device_index >= len(track.devices):
            return _err("set_device_param", "Device index out of range")
        device = track.devices[device_index]
        for param in device.parameters:
            if param.name.lower() == param_name.lower():
                param.value = value
                return _ok("set_device_param", {"param": param.name, "value": value})
        return _err("set_device_param", f"Parameter '{param_name}' not found on device")

    # ------------------------------------------------------------------
    # Transport actions
    # ------------------------------------------------------------------

    def _handle_play(self, _p: dict) -> dict:
        self._song.start_playing()
        return _ok("play")

    def _handle_stop(self, _p: dict) -> dict:
        self._song.stop_playing()
        return _ok("stop")

    def _handle_set_tempo(self, p: dict) -> dict:
        bpm = float(p["bpm"])
        if not 20.0 <= bpm <= 999.0:
            return _err("set_tempo", "BPM must be 20–999")
        self._song.tempo = bpm
        return _ok("set_tempo", {"bpm": bpm})

    def _handle_set_time_signature(self, p: dict) -> dict:
        num = int(p.get("numerator", 4))
        den = int(p.get("denominator", 4))
        self._song.signature_numerator = num
        self._song.signature_denominator = den
        return _ok("set_time_signature", {"numerator": num, "denominator": den})

    def _handle_jump_to_bar(self, p: dict) -> dict:
        bar = int(p.get("bar", 1))
        beats_per_bar = self._song.signature_numerator
        # Live's current_song_time is in beats, bars are 1-indexed
        self._song.current_song_time = (bar - 1) * beats_per_bar
        return _ok("jump_to_bar", {"bar": bar})

    # ------------------------------------------------------------------
    # Session actions
    # ------------------------------------------------------------------

    def _handle_get_session_info(self, _p: dict) -> dict:
        tracks = []
        for i, track in enumerate(self._song.tracks):
            clips = []
            for j, slot in enumerate(track.clip_slots):
                if slot.has_clip:
                    clips.append({
                        "slot_index": j,
                        "name": slot.clip.name,
                        "length": slot.clip.length,
                        "is_playing": slot.clip.is_playing,
                    })
            tracks.append({
                "index": i,
                "name": track.name,
                "is_midi": track.has_midi_input,
                "muted": track.mute,
                "soloed": track.solo,
                "clips": clips,
            })
        return _ok("get_session_info", {
            "tempo": self._song.tempo,
            "numerator": self._song.signature_numerator,
            "denominator": self._song.signature_denominator,
            "is_playing": self._song.is_playing,
            "tracks": tracks,
        })

    def _handle_fire_clip(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        clip_slot = track.clip_slots[slot_idx]
        if not clip_slot.has_clip:
            return _err("fire_clip", "No clip at slot")
        clip_slot.fire()
        return _ok("fire_clip", {"track_index": p["track_index"], "slot_index": slot_idx})

    def _handle_stop_clip(self, p: dict) -> dict:
        track = self._get_track(p)
        slot_idx = p.get("slot_index", 0)
        track.clip_slots[slot_idx].stop()
        return _ok("stop_clip", {"track_index": p["track_index"], "slot_index": slot_idx})

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _get_track(self, p: dict):
        idx = p.get("track_index", 0)
        tracks = self._song.tracks
        if idx < 0 or idx >= len(tracks):
            raise IndexError(f"Track index {idx} out of range (0–{len(tracks)-1})")
        return tracks[idx]

    def _load_device_by_name(self, track, name: str, instrument: bool):
        """Best-effort device load via Live's browser (Live 11+)."""
        browser = self._song.get_root_if_supported()
        # In real implementations use Live.Application.get_application().browser
        # and call browser.load_item with a BrowserItem. This stub logs intent.
        self._surface.log_message(f"AbletonBrain: load_device '{name}' (instrument={instrument}) — browser API needed")
