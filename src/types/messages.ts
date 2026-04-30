import { AbletonAction } from './actions'

export type MessageRole = 'user' | 'assistant'
export type MessageStatus = 'thinking' | 'complete' | 'error' | 'cancelled'

export interface WsResponse {
  success: boolean
  action: string
  result?: Record<string, unknown>
  error?: string
}

export interface ActionResult {
  action: AbletonAction
  response: WsResponse
}

export interface ChatMessage {
  id: string
  role: MessageRole
  text: string
  status?: MessageStatus
  actions?: AbletonAction[]
  actionResults?: ActionResult[]
  timestamp: number
}

export interface ActionPreview {
  id: string
  actions: AbletonAction[]
}

export interface AIResponseEvent {
  status?: 'thinking' | 'complete' | 'cancelled' | 'error'
  actions?: AbletonAction[]
  results?: ActionResult[]
  error?: string
}
