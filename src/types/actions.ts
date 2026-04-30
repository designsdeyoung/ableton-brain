// All Ableton action types and their parameter shapes

export interface MidiNote {
  pitch: number      // 0–127
  start: number      // beat position (0 = clip start)
  duration: number   // in beats
  velocity?: number  // 1–127, default 90
}

// Track actions
export interface CreateMidiTrackParams { index?: number; name?: string }
export interface CreateAudioTrackParams { index?: number; name?: string }
export interface SetTrackNameParams { track_index: number; name: string }
export interface SetTrackVolumeParams { track_index: number; volume: number }
export interface SetTrackPanParams { track_index: number; pan: number }
export interface TrackIndexParams { track_index: number }
export interface DeleteTrackParams { track_index: number }

// Clip actions
export interface CreateClipParams { track_index: number; slot_index?: number; length?: number; name?: string }
export interface AddNotesParams { track_index: number; slot_index?: number; notes: MidiNote[] }
export interface ClearClipParams { track_index: number; slot_index?: number }
export interface SetClipNameParams { track_index: number; slot_index?: number; name: string }
export interface SetClipLoopStartParams { track_index: number; slot_index?: number; loop_start: number }
export interface SetClipLoopEndParams { track_index: number; slot_index?: number; loop_end: number }
export interface DuplicateClipParams { track_index: number; slot_index?: number; dest_slot_index?: number }

// Device actions
export interface LoadInstrumentParams { track_index: number; name: string }
export interface LoadEffectParams { track_index: number; name: string }
export interface SetDeviceParamParams { track_index: number; device_index?: number; param_name: string; value: number }

// Transport actions
export interface PlayParams {}
export interface StopParams {}
export interface SetTempoParams { bpm: number }
export interface SetTimeSigParams { numerator: number; denominator: number }
export interface JumpToBarParams { bar: number }

// Session actions
export interface GetSessionInfoParams {}
export interface FireClipParams { track_index: number; slot_index?: number }
export interface StopClipParams { track_index: number; slot_index?: number }

export type ActionType =
  | 'create_midi_track' | 'create_audio_track' | 'set_track_name'
  | 'set_track_volume' | 'set_track_pan'
  | 'mute_track' | 'unmute_track' | 'solo_track' | 'unsolo_track'
  | 'arm_track' | 'disarm_track' | 'delete_track'
  | 'create_clip' | 'add_notes' | 'clear_clip' | 'set_clip_name'
  | 'set_clip_loop_start' | 'set_clip_loop_end' | 'duplicate_clip'
  | 'load_instrument' | 'load_effect' | 'set_device_param'
  | 'play' | 'stop' | 'set_tempo' | 'set_time_signature' | 'jump_to_bar'
  | 'get_session_info' | 'fire_clip' | 'stop_clip'

export interface AbletonAction {
  action: ActionType
  params: Record<string, unknown>
}

export const VALID_ACTIONS = new Set<ActionType>([
  'create_midi_track', 'create_audio_track', 'set_track_name',
  'set_track_volume', 'set_track_pan',
  'mute_track', 'unmute_track', 'solo_track', 'unsolo_track',
  'arm_track', 'disarm_track', 'delete_track',
  'create_clip', 'add_notes', 'clear_clip', 'set_clip_name',
  'set_clip_loop_start', 'set_clip_loop_end', 'duplicate_clip',
  'load_instrument', 'load_effect', 'set_device_param',
  'play', 'stop', 'set_tempo', 'set_time_signature', 'jump_to_bar',
  'get_session_info', 'fire_clip', 'stop_clip',
])

// Human-readable descriptions for UI display
export function describeAction(a: AbletonAction): string {
  const p = a.params as Record<string, unknown>
  switch (a.action) {
    case 'create_midi_track': return `Create MIDI track${p.name ? ` "${p.name}"` : ''}`
    case 'create_audio_track': return `Create audio track${p.name ? ` "${p.name}"` : ''}`
    case 'set_track_name': return `Rename track ${p.track_index} to "${p.name}"`
    case 'set_track_volume': return `Set track ${p.track_index} volume to ${Math.round((p.volume as number) * 100)}%`
    case 'set_track_pan': return `Pan track ${p.track_index} to ${p.pan}`
    case 'mute_track': return `Mute track ${p.track_index}`
    case 'unmute_track': return `Unmute track ${p.track_index}`
    case 'solo_track': return `Solo track ${p.track_index}`
    case 'unsolo_track': return `Unsolo track ${p.track_index}`
    case 'arm_track': return `Arm track ${p.track_index} for recording`
    case 'disarm_track': return `Disarm track ${p.track_index}`
    case 'delete_track': return `Delete track ${p.track_index}`
    case 'create_clip': return `Create ${p.length ?? 4}-bar clip on track ${p.track_index}, slot ${p.slot_index ?? 0}`
    case 'add_notes': {
      const notes = p.notes as MidiNote[] | undefined
      return `Add ${notes?.length ?? '?'} note${(notes?.length ?? 0) !== 1 ? 's' : ''} to track ${p.track_index}`
    }
    case 'clear_clip': return `Clear clip on track ${p.track_index}`
    case 'set_clip_name': return `Name clip "${p.name}"`
    case 'set_clip_loop_start': return `Set clip loop start to ${p.loop_start}`
    case 'set_clip_loop_end': return `Set clip loop end to ${p.loop_end}`
    case 'duplicate_clip': return `Duplicate clip on track ${p.track_index}, slot ${p.slot_index ?? 0}`
    case 'load_instrument': return `Load instrument "${p.name}" on track ${p.track_index}`
    case 'load_effect': return `Load effect "${p.name}" on track ${p.track_index}`
    case 'set_device_param': return `Set "${p.param_name}" to ${p.value} on track ${p.track_index}`
    case 'play': return `Start playback`
    case 'stop': return `Stop playback`
    case 'set_tempo': return `Set tempo to ${p.bpm} BPM`
    case 'set_time_signature': return `Set time signature to ${p.numerator}/${p.denominator}`
    case 'jump_to_bar': return `Jump to bar ${p.bar}`
    case 'get_session_info': return `Read session state`
    case 'fire_clip': return `Fire clip on track ${p.track_index}, slot ${p.slot_index ?? 0}`
    case 'stop_clip': return `Stop clip on track ${p.track_index}, slot ${p.slot_index ?? 0}`
    default: return `Execute: ${a.action}`
  }
}
