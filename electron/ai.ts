/**
 * OpenAI integration — interprets natural language → Ableton action arrays.
 */

import OpenAI from 'openai'
import { AbletonAction, VALID_ACTIONS } from '../src/types/actions'
import type { AppSettings } from './store'

const ACTIONS_SCHEMA = `
Available actions (send as JSON array of {action, params} objects):

TRACK ACTIONS
- create_midi_track    {index?: number, name?: string}
- create_audio_track   {index?: number, name?: string}
- set_track_name       {track_index: number, name: string}
- set_track_volume     {track_index: number, volume: number}  // 0.0–1.0
- set_track_pan        {track_index: number, pan: number}     // -1.0 to 1.0
- mute_track           {track_index: number}
- unmute_track         {track_index: number}
- solo_track           {track_index: number}
- unsolo_track         {track_index: number}
- arm_track            {track_index: number}
- disarm_track         {track_index: number}
- delete_track         {track_index: number}

CLIP ACTIONS
- create_clip          {track_index: number, slot_index?: number, length?: number, name?: string}
  // length is in beats (4 = 1 bar in 4/4)
- add_notes            {track_index: number, slot_index?: number, notes: [{pitch, start, duration, velocity?}]}
  // pitch: MIDI 0–127, start/duration in beats
- clear_clip           {track_index: number, slot_index?: number}
- set_clip_name        {track_index: number, slot_index?: number, name: string}
- set_clip_loop_start  {track_index: number, slot_index?: number, loop_start: number}
- set_clip_loop_end    {track_index: number, slot_index?: number, loop_end: number}
- duplicate_clip       {track_index: number, slot_index?: number, dest_slot_index?: number}

DEVICE ACTIONS
- load_instrument      {track_index: number, name: string}
- load_effect          {track_index: number, name: string}
- set_device_param     {track_index: number, device_index?: number, param_name: string, value: number}

TRANSPORT ACTIONS
- play                 {}
- stop                 {}
- set_tempo            {bpm: number}
- set_time_signature   {numerator: number, denominator: number}
- jump_to_bar          {bar: number}

SESSION ACTIONS
- get_session_info     {}
- fire_clip            {track_index: number, slot_index?: number}
- stop_clip            {track_index: number, slot_index?: number}

MUSIC THEORY REFERENCE (use when converting chords/scales to MIDI pitches)
MIDI note numbers: C4=60, D4=62, E4=64, F4=65, G4=67, A4=69, B4=71
Semitones: C=0,C#=1,D=2,D#=3,E=4,F=5,F#=6,G=7,G#=8,A=9,A#=10,B=11
Major chord intervals: [0, 4, 7]
Minor chord intervals: [0, 3, 7]
dom7 intervals: [0, 4, 7, 10]
maj7 intervals: [0, 4, 7, 11]
min7 intervals: [0, 3, 7, 10]

GM Drum map: Kick=36, Snare=38, Closed HH=42, Open HH=46, Clap=39
`

function buildSystemPrompt(sessionState: Record<string, unknown>): string {
  return `You are AbletonGPT — an AI music production assistant that controls Ableton Live.

The user will describe what they want to create or change in their Ableton session.
You must respond with a JSON array of actions to execute in sequence.

Current session state:
${JSON.stringify(sessionState, null, 2)}

${ACTIONS_SCHEMA}

Rules:
- ALWAYS respond with ONLY a JSON array of action objects. No text, no explanation, no markdown fences.
- Keep action sequences logical: create tracks before clips, create clips before adding notes.
- Use track_index 0 for the first track created (Ableton returns the real index in results).
- Use musically sensible defaults: velocity 80–100, appropriate note lengths.
- When user says a chord name (e.g. "C minor"), convert to correct MIDI pitches.
- Beat positions: beats start at 0 in Ableton clip time. 1 bar = 4 beats in 4/4.
- For drum patterns: use slot_index 0 for clip, put all drum hits in one add_notes call.
- When user says "chord progression" like "i iv VI VII" in C minor, create one clip per chord OR all chords in one clip stacked in sequence.
- Default: put chords in sequence (each 4 beats apart) within a single clip.

Example response for "add a C major chord on a new track":
[
  {"action":"create_midi_track","params":{"index":-1,"name":"Chords"}},
  {"action":"create_clip","params":{"track_index":0,"slot_index":0,"length":4}},
  {"action":"add_notes","params":{"track_index":0,"slot_index":0,"notes":[
    {"pitch":60,"start":0,"duration":4,"velocity":90},
    {"pitch":64,"start":0,"duration":4,"velocity":90},
    {"pitch":67,"start":0,"duration":4,"velocity":90}
  ]}}
]`
}

let _client: OpenAI | null = null
let _lastApiKey = ''

function getClient(apiKey: string): OpenAI {
  if (!_client || _lastApiKey !== apiKey) {
    _client = new OpenAI({ apiKey })
    _lastApiKey = apiKey
  }
  return _client
}

export async function interpretMessage(
  userMessage: string,
  sessionState: Record<string, unknown>,
  settings: Pick<AppSettings, 'openaiApiKey' | 'model'>,
): Promise<AbletonAction[]> {
  const client = getClient(settings.openaiApiKey)

  const completion = await client.chat.completions.create({
    model: settings.model,
    messages: [
      { role: 'system', content: buildSystemPrompt(sessionState) },
      { role: 'user', content: userMessage },
    ],
    temperature: 0.2,
    max_tokens: 2048,
    response_format: { type: 'json_object' },
  })

  const raw = completion.choices[0]?.message?.content ?? '[]'

  // Parse the JSON — handle both array and {"actions":[...]} envelope
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(`AI returned invalid JSON: ${raw.slice(0, 200)}`)
  }

  let actions: unknown[]
  if (Array.isArray(parsed)) {
    actions = parsed
  } else if (parsed && typeof parsed === 'object' && 'actions' in parsed && Array.isArray((parsed as Record<string, unknown>).actions)) {
    actions = (parsed as Record<string, unknown>).actions as unknown[]
  } else {
    throw new Error('AI response was not an action array')
  }

  // Validate and filter to known action types
  const validated = actions.filter((a): a is AbletonAction => {
    if (typeof a !== 'object' || a === null) return false
    const c = a as Record<string, unknown>
    if (typeof c.action !== 'string') return false
    if (!VALID_ACTIONS.has(c.action as AbletonAction['action'])) {
      console.warn(`[ai] Unknown action filtered out: ${c.action}`)
      return false
    }
    if (typeof c.params !== 'object' || c.params === null) {
      c.params = {}
    }
    return true
  })

  if (validated.length === 0) {
    throw new Error('AI returned no valid actions')
  }

  return validated
}
