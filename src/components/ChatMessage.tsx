import { useState } from 'react'
import type { ChatMessage as ChatMessageType } from '../types/messages'
import { describeAction } from '../types/actions'

interface Props {
  message: ChatMessageType
}

function ThinkingDots() {
  return (
    <span className="flex gap-1 items-center h-4 py-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.9s' }}
        />
      ))}
    </span>
  )
}

export default function ChatMessage({ message }: Props) {
  const [actionsOpen, setActionsOpen] = useState(false)
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end animate-fade-in">
        <div className="max-w-[80%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-white/10 text-white/90 text-sm leading-relaxed">
          {message.text}
        </div>
      </div>
    )
  }

  // Assistant message
  return (
    <div className="flex flex-col gap-1 animate-fade-in">
      <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white/5 border border-white/8 text-white/80 text-sm leading-relaxed">
        {message.status === 'thinking' ? (
          <ThinkingDots />
        ) : message.status === 'error' ? (
          <span className="text-red-400">{message.text || 'Something went wrong.'}</span>
        ) : message.status === 'cancelled' ? (
          <span className="text-white/40 italic">Action cancelled.</span>
        ) : (
          <>
            {message.actions && message.actions.length > 0 ? (
              <div className="flex flex-col gap-1">
                <span className="text-white/50 text-xs mb-1">
                  {message.actions.length} action{message.actions.length !== 1 ? 's' : ''} executed
                </span>
                <button
                  className="text-left text-xs text-accent hover:text-accent-dark transition-colors"
                  onClick={() => setActionsOpen((o) => !o)}
                >
                  {actionsOpen ? '▾ Hide actions' : '▸ Show actions'}
                </button>
                {actionsOpen && (
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {message.actions.map((a, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-white/60 font-mono">
                        <span className="text-accent mt-0.5 shrink-0">✓</span>
                        <span>{describeAction(a)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <span>{message.text || 'Done.'}</span>
            )}
          </>
        )}
      </div>
      <span className="ml-1 text-[10px] text-white/20">
        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  )
}
