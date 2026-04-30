"""Music theory helpers: chords, scales, progressions, MIDI note conversion."""

from typing import List

# ── Note name → semitone (C=0) ────────────────────────────────────────────────
_NOTE_MAP = {
    "C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3,
    "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8,
    "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11,
}

# ── Chord intervals (semitones from root) ─────────────────────────────────────
_CHORD_INTERVALS = {
    "major":   [0, 4, 7],
    "minor":   [0, 3, 7],
    "maj7":    [0, 4, 7, 11],
    "min7":    [0, 3, 7, 10],
    "dom7":    [0, 4, 7, 10],
    "dim":     [0, 3, 6],
    "dim7":    [0, 3, 6, 9],
    "aug":     [0, 4, 8],
    "sus2":    [0, 2, 7],
    "sus4":    [0, 5, 7],
    "maj9":    [0, 4, 7, 11, 14],
    "min9":    [0, 3, 7, 10, 14],
    "add9":    [0, 4, 7, 14],
    "6":       [0, 4, 7, 9],
    "min6":    [0, 3, 7, 9],
    "9":       [0, 4, 7, 10, 14],
    "maj11":   [0, 4, 7, 11, 14, 17],
    "min11":   [0, 3, 7, 10, 14, 17],
}

# ── Scale intervals (degrees from root, within one octave) ────────────────────
_SCALE_INTERVALS = {
    "major":             [0, 2, 4, 5, 7, 9, 11],
    "minor":             [0, 2, 3, 5, 7, 8, 10],
    "dorian":            [0, 2, 3, 5, 7, 9, 10],
    "phrygian":          [0, 1, 3, 5, 7, 8, 10],
    "lydian":            [0, 2, 4, 6, 7, 9, 11],
    "mixolydian":        [0, 2, 4, 5, 7, 9, 10],
    "locrian":           [0, 1, 3, 5, 6, 8, 10],
    "pentatonic_major":  [0, 2, 4, 7, 9],
    "pentatonic_minor":  [0, 3, 5, 7, 10],
    "blues":             [0, 3, 5, 6, 7, 10],
    "harmonic_minor":    [0, 2, 3, 5, 7, 8, 11],
    "melodic_minor":     [0, 2, 3, 5, 7, 9, 11],
    "whole_tone":        [0, 2, 4, 6, 8, 10],
    "diminished":        [0, 2, 3, 5, 6, 8, 9, 11],
}

# ── Roman numeral → scale degree (0-indexed) ──────────────────────────────────
_ROMAN_TO_DEGREE = {
    "I": 0, "II": 1, "III": 2, "IV": 3, "V": 4, "VI": 5, "VII": 6,
    "i": 0, "ii": 1, "iii": 2, "iv": 3, "v": 4, "vi": 5, "vii": 6,
}

# Chord quality implied by scale degree in major/minor
_MAJOR_QUALITIES = ["major", "minor", "minor", "major", "major", "minor", "dim"]
_MINOR_QUALITIES = ["minor", "dim",   "major", "minor", "minor", "major", "major"]


# ── Public API ────────────────────────────────────────────────────────────────

def note_name_to_midi(name: str) -> int:
    """Convert a note name like 'C4' or 'F#3' to a MIDI pitch number."""
    # Split into note + octave
    if len(name) >= 2 and name[-1].isdigit():
        octave = int(name[-1])
        note = name[:-1]
    elif len(name) >= 3 and name[-2] == '-' and name[-1].isdigit():
        octave = -int(name[-1])
        note = name[:-2]
    else:
        raise ValueError(f"Cannot parse note name: {name!r}")

    if note not in _NOTE_MAP:
        raise ValueError(f"Unknown note: {note!r}")

    return (_NOTE_MAP[note] + 12) + (octave * 12)


def chord_to_notes(root: str, quality: str = "major", octave: int = 4) -> List[int]:
    """Return MIDI pitches for a chord.

    Args:
        root: Note name, e.g. "C", "F#", "Bb"
        quality: Chord quality, e.g. "major", "minor", "dom7"
        octave: MIDI octave (default 4 → middle C range)

    Returns:
        List of MIDI pitch integers
    """
    if root not in _NOTE_MAP:
        raise ValueError(f"Unknown root note: {root!r}")
    if quality not in _CHORD_INTERVALS:
        raise ValueError(f"Unknown chord quality: {quality!r}. Choose from: {list(_CHORD_INTERVALS)}")

    root_midi = _NOTE_MAP[root] + 12 + (octave * 12)
    return [root_midi + interval for interval in _CHORD_INTERVALS[quality]]


def scale_notes(root: str, scale_type: str = "major", octave_range: int = 1) -> List[int]:
    """Return MIDI pitches for a scale spanning `octave_range` octaves.

    Args:
        root: Root note name, e.g. "C"
        scale_type: Scale name, e.g. "minor", "dorian"
        octave_range: How many octaves to span (default 1)

    Returns:
        List of MIDI pitch integers (ascending)
    """
    if root not in _NOTE_MAP:
        raise ValueError(f"Unknown root note: {root!r}")
    if scale_type not in _SCALE_INTERVALS:
        raise ValueError(f"Unknown scale: {scale_type!r}. Choose from: {list(_SCALE_INTERVALS)}")

    intervals = _SCALE_INTERVALS[scale_type]
    root_midi = _NOTE_MAP[root] + 12 + (4 * 12)  # start at octave 4
    notes = []
    for oct_offset in range(octave_range):
        for interval in intervals:
            notes.append(root_midi + (oct_offset * 12) + interval)
    # Add the final root of the last octave
    notes.append(root_midi + (octave_range * 12))
    return notes


def progression_to_chords(root: str, progression: List[str], scale: str = "major") -> List[List[int]]:
    """Convert a Roman numeral chord progression to lists of MIDI pitches.

    Args:
        root: Key root, e.g. "C"
        progression: List of Roman numerals, e.g. ["I", "IV", "V", "vi"]
        scale: "major" or "minor" (determines chord qualities)

    Returns:
        List of chord note lists (each a list of MIDI pitches)
    """
    if root not in _NOTE_MAP:
        raise ValueError(f"Unknown root: {root!r}")

    scale_intervals = _SCALE_INTERVALS.get("major" if scale == "major" else "minor", _SCALE_INTERVALS["major"])
    qualities = _MAJOR_QUALITIES if scale == "major" else _MINOR_QUALITIES

    root_midi_base = _NOTE_MAP[root] + 12 + (4 * 12)  # octave 4
    result = []

    for numeral in progression:
        # Strip accidentals for quality lookup (e.g. "bVII" → "VII")
        clean = numeral.lstrip("b#")
        degree = _ROMAN_TO_DEGREE.get(clean)
        if degree is None:
            raise ValueError(f"Unknown Roman numeral: {numeral!r}")

        # Determine quality: uppercase = major/dom/aug, lowercase = minor/dim
        if clean.upper() == clean:
            quality = qualities[degree]
        else:
            # Lowercase — minor or dim
            quality = qualities[degree]

        chord_root_midi = root_midi_base + scale_intervals[degree]
        intervals = _CHORD_INTERVALS[quality]
        result.append([chord_root_midi + i for i in intervals])

    return result


def quantize_to_grid(time: float, grid_size: float = 0.25) -> float:
    """Snap a time value (in beats) to the nearest grid subdivision.

    Args:
        time: Time in beats
        grid_size: Grid size in beats (0.25 = 16th note, 0.5 = 8th note, 1.0 = quarter)

    Returns:
        Quantized time value
    """
    if grid_size <= 0:
        raise ValueError("grid_size must be positive")
    return round(round(time / grid_size) * grid_size, 10)


# ── GM Drum map constants ──────────────────────────────────────────────────────
class DrumMap:
    KICK = 36
    SNARE = 38
    CLAP = 39
    CLOSED_HH = 42
    OPEN_HH = 46
    LOW_TOM = 41
    MID_TOM = 45
    HIGH_TOM = 48
    CRASH = 49
    RIDE = 51
    RIM = 37
