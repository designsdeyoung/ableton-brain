import { useState, useEffect, useRef, useCallback } from 'react'
import type { ChatMessage, AIResponseEvent } from '../types/messages'
import type { ActionPreview } from '../types/messages'

function uid() {
  return Math.random().toString(36).slice(2)
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState<ActionPreview | null>(null)
  const [isSending, setIsSending] = useState(false)
  const thinkingIdRef = useRef<string | null>(null)

  // Listen for AI responses from main process
  useEffect(() => {
    if (!window.electronAPI) return

    const onAIResponse = (_: unknown, data: AIResponseEvent) => {
      if (data.status === 'thinking') {
        const id = uid()
        thinkingIdRef.current = id
        setMessages((prev) => [
          ...prev,
          { id, role: 'assistant', text: '', status: 'thinking', timestamp: Date.now() },
        ])
        return
      }

      if (data.status === 'complete') {
        const id = thinkingIdRef.current ?? uid()
        thinkingIdRef.current = null
        setMessages((prev) =>
          prev.map((m) =>
            m.id === id
              ? { ...m, status: 'complete', actions: data.actions, actionResults: data.results }
              : m,
          ),
        )
        setIsSending(false)
        return
      }

      if (data.status === 'cancelled') {
        const id = thinkingIdRef.current ?? uid()
        thinkingIdRef.current = null
        setMessages((prev) =>
          prev.map((m) =>
            m.id === id ? { ...m, status: 'cancelled', text: 'Action cancelled.' } : m,
          ),
        )
        setIsSending(false)
        return
      }

      if (data.status === 'error') {
        const id = thinkingIdRef.current ?? uid()
        thinkingIdRef.current = null
        setMessages((prev) =>
          prev.map((m) =>
            m.id === id
              ? { ...m, status: 'error', text: data.error ?? 'An error occurred.' }
              : m,
          ),
        )
        setIsSending(false)
        return
      }
    }

    const onActionPreview = (_: unknown, data: ActionPreview) => {
      setPending(data)
    }

    window.electronAPI.onAIResponse(onAIResponse as Parameters<typeof window.electronAPI.onAIResponse>[0])
    window.electronAPI.onActionPreview(onActionPreview as Parameters<typeof window.electronAPI.onActionPreview>[0])

    return () => {
      window.electronAPI?.removeListener('ai-response', onAIResponse as Parameters<typeof window.electronAPI.removeListener>[1])
      window.electronAPI?.removeListener('action-preview', onActionPreview as Parameters<typeof window.electronAPI.removeListener>[1])
    }
  }, [])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isSending) return
    setIsSending(true)

    const userMsg: ChatMessage = {
      id: uid(),
      role: 'user',
      text: text.trim(),
      timestamp: Date.now(),
    }
    setMessages((prev) => [...prev, userMsg])

    try {
      await window.electronAPI?.sendMessage(text.trim())
    } catch {
      setIsSending(false)
    }
  }, [isSending])

  const confirmPreview = useCallback((id: string) => {
    setPending(null)
    window.electronAPI?.confirmAction(id)
  }, [])

  const cancelPreview = useCallback((id: string) => {
    setPending(null)
    window.electronAPI?.cancelAction(id)
  }, [])

  return { messages, pending, isSending, sendMessage, confirmPreview, cancelPreview }
}
