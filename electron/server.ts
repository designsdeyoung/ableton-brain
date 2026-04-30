/**
 * WebSocket client that connects Electron to the Ableton Remote Script.
 * Runs in the main process. Auto-reconnects every 3s on disconnect.
 */

import WebSocket from 'ws'
import { EventEmitter } from 'events'
import { getSettings } from './store'

export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting'

export interface WsResponse {
  success: boolean
  action: string
  result?: Record<string, unknown>
  error?: string
}

const RECONNECT_INTERVAL_MS = 3000

export class AbletonWSClient extends EventEmitter {
  private ws: WebSocket | null = null
  private status: ConnectionStatus = 'disconnected'
  private queue: string[] = []
  private pendingResolvers = new Map<string, (res: WsResponse) => void>()
  private reconnectTimer: NodeJS.Timeout | null = null
  private destroyed = false

  connect() {
    if (this.destroyed) return
    const { abletonWsPort } = getSettings()
    const url = `ws://localhost:${abletonWsPort}`
    this._setStatus('connecting')

    const ws = new WebSocket(url)
    this.ws = ws

    ws.on('open', () => {
      this._setStatus('connected')
      this._flushQueue()
    })

    ws.on('message', (data: WebSocket.RawData) => {
      try {
        const res = JSON.parse(data.toString()) as WsResponse
        this.emit('message', res)
        // Resolve pending promise if we have one keyed by action
        const resolve = this.pendingResolvers.get(res.action)
        if (resolve) {
          this.pendingResolvers.delete(res.action)
          resolve(res)
        }
      } catch {
        // malformed JSON — ignore
      }
    })

    ws.on('close', () => {
      this.ws = null
      this._setStatus('disconnected')
      this._scheduleReconnect()
    })

    ws.on('error', () => {
      // 'close' will fire after error — just swallow
    })
  }

  send(payload: object): Promise<WsResponse> {
    const action = (payload as { action?: string }).action ?? 'unknown'
    const raw = JSON.stringify(payload)

    return new Promise((resolve) => {
      this.pendingResolvers.set(action, resolve)

      if (this.status === 'connected' && this.ws) {
        this.ws.send(raw)
      } else {
        this.queue.push(raw)
      }

      // Safety timeout — resolve with error after 10s
      setTimeout(() => {
        if (this.pendingResolvers.has(action)) {
          this.pendingResolvers.delete(action)
          resolve({ success: false, action, error: 'Request timed out' })
        }
      }, 10_000)
    })
  }

  getStatus(): ConnectionStatus {
    return this.status
  }

  ping(): Promise<number> {
    const start = Date.now()
    return this.send({ action: 'ping', params: {} }).then(() => Date.now() - start)
  }

  destroy() {
    this.destroyed = true
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.ws?.close()
  }

  private _setStatus(s: ConnectionStatus) {
    this.status = s
    this.emit('status', s)
  }

  private _flushQueue() {
    while (this.queue.length && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(this.queue.shift()!)
    }
  }

  private _scheduleReconnect() {
    if (this.destroyed) return
    this.reconnectTimer = setTimeout(() => this.connect(), RECONNECT_INTERVAL_MS)
  }
}

export const abletonClient = new AbletonWSClient()
