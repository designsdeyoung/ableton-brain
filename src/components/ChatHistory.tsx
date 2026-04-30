import { useEffect, useRef } from 'react'
import type { ChatMessage } from '../types/messages'
import ChatMessageComponent from './ChatMessage'

interface Props {
  messages: ChatMessage[]
}

export default function ChatHistory({ messages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-white/20 select-none">
        <div className="text-3xl">🎛️</div>
        <p className="text-sm text-center leading-relaxed px-6">
          Tell me what to create in Ableton.<br />
          <span className="text-white/30 text-xs">e.g. "Add a 4-bar chord progression in C minor"</span>
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto flex flex-col gap-3 px-3 py-3 scroll-smooth">
      {messages.map((m) => (
        <ChatMessageComponent key={m.id} message={m} />
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
