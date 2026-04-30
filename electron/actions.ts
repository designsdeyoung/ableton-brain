/**
 * Executes a sequence of Ableton actions over WebSocket.
 * Waits for each response before sending the next action.
 * Passes results forward so later actions can reference earlier ones.
 */

import { AbletonAction, VALID_ACTIONS } from '../src/types/actions'
import type { AbletonWSClient } from './server'
import type { WsResponse } from '../src/types/messages'

export interface ActionResult {
  action: AbletonAction
  response: WsResponse
}

const DEFAULT_DELAY_MS = 500

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

export function validateActions(actions: unknown[]): AbletonAction[] {
  return actions.filter((a): a is AbletonAction => {
    if (typeof a !== 'object' || a === null) return false
    const candidate = a as Record<string, unknown>
    return typeof candidate.action === 'string' && VALID_ACTIONS.has(candidate.action as AbletonAction['action'])
  })
}

export async function executeActions(
  actions: AbletonAction[],
  client: Pick<AbletonWSClient, 'send'>,
  delayMs: number = DEFAULT_DELAY_MS,
): Promise<ActionResult[]> {
  const results: ActionResult[] = []
  // Tracks resolved track indices from create_midi_track / create_audio_track
  const trackIndexMap = new Map<number, number>()

  for (let i = 0; i < actions.length; i++) {
    const action = actions[i]

    // Remap placeholder track indices if a previous create returned a real index
    const params = { ...action.params }
    if (typeof params.track_index === 'number') {
      const remapped = trackIndexMap.get(params.track_index)
      if (remapped !== undefined) {
        params.track_index = remapped
      }
    }

    const payload = { action: action.action, params }
    const response = await client.send(payload)

    if (!response.success) {
      throw new Error(
        `Action "${action.action}" failed at step ${i + 1}: ${response.error ?? 'Unknown error'}`
      )
    }

    // If this was a track creation, record the real track index for subsequent actions
    if (
      (action.action === 'create_midi_track' || action.action === 'create_audio_track') &&
      response.result &&
      typeof response.result.track_index === 'number'
    ) {
      const placeholderIdx = (params.index as number | undefined) ?? -1
      trackIndexMap.set(placeholderIdx, response.result.track_index)
    }

    results.push({ action: { ...action, params }, response })

    if (i < actions.length - 1) {
      await sleep(delayMs)
    }
  }

  return results
}

export type { AbletonWSClient } from './server'
