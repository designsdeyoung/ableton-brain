# AbletonBrain Remote Script — Installation Guide

AbletonBrain is a MIDI Remote Script that runs inside Ableton Live and exposes a WebSocket server on `ws://localhost:39050`. The AbletonGPT Electron overlay connects to this server to control your Live session via AI.

---

## Requirements

- Ableton Live 10, 11, or 12 (Suite, Standard, or Intro — any edition with MIDI Remote Script support)
- Python 3 is **not** needed separately; Ableton bundles its own Python runtime
- The `websockets` package must be available to Ableton's bundled Python

### Install the `websockets` package into Ableton's Python

**macOS:**
```bash
/Applications/Ableton\ Live\ 12\ Suite.app/Contents/MacOS/python3 -m pip install websockets
```

**Windows (Run as Administrator):**
```cmd
"C:\ProgramData\Ableton\Live 12 Suite\Program\python3.exe" -m pip install websockets
```

> Adjust the path for your Ableton version (10, 11, or 12) and edition (Suite, Standard, Intro).

---

## Installation Steps

### Step 1 — Find the MIDI Remote Scripts folder

**macOS:**
```
/Applications/Ableton Live 12 Suite.app/Contents/App-Resources/MIDI Remote Scripts/
```

**Windows:**
```
C:\ProgramData\Ableton\Live 12 Suite\Resources\MIDI Remote Scripts\
```

> Replace `12 Suite` with your version and edition.

### Step 2 — Copy the AbletonBrain folder

Copy the entire `AbletonBrain` folder (the one containing `__init__.py`) into the MIDI Remote Scripts directory.

The final path should look like:
```
MIDI Remote Scripts/
  AbletonBrain/
    __init__.py
    server.py
    handlers.py
    midi_utils.py
    README.md
```

### Step 3 — Configure in Ableton Live

1. Open **Ableton Live**
2. Go to **Preferences** → **Link / Tempo / MIDI** (Live 11+) or **Preferences → MIDI** (Live 10)
3. Under **Control Surface**, click one of the dropdown slots and select **AbletonBrain**
4. Leave **Input** and **Output** as **None**
5. Click **OK** / close Preferences

### Step 4 — Restart Ableton Live

Fully quit and reopen Ableton Live. The Remote Script loads on startup.

### Step 5 — Verify

After Ableton opens, check the **Log.txt** file for a line like:
```
AbletonBrain: WebSocket server started on ws://localhost:39050
```

**Log locations:**
- macOS: `~/Library/Preferences/Ableton/Live x.x.x/Log.txt`
- Windows: `%APPDATA%\Ableton\Live x.x.x\Preferences\Log.txt`

You can also test with a WebSocket client:
```bash
# Install wscat if needed: npm install -g wscat
wscat -c ws://localhost:39050
# Then type a JSON message:
{"action":"get_session_info","params":{}}
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "AbletonBrain" not in dropdown | Verify the folder is in the correct MIDI Remote Scripts directory and contains `__init__.py` |
| WebSocket not responding | Check Log.txt for errors; ensure `websockets` is installed for Ableton's Python |
| `websockets` import error | Follow Step 0 to install the package into Ableton's bundled Python |
| Port already in use | Another process is on 39050; quit it or change the port in `server.py` (also update the Electron app setting) |
| "Max tracks reached" | Ableton limits tracks based on edition |

---

## Security Note

AbletonBrain binds to **localhost only** (`127.0.0.1:39050`). It is not accessible from other machines on your network.

---

## Uninstalling

1. In Ableton Preferences, set the AbletonBrain Control Surface slot back to **None**
2. Delete the `AbletonBrain` folder from the MIDI Remote Scripts directory
3. Restart Ableton Live
