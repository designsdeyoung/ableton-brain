import { useState, useRef, KeyboardEvent } from 'react'

interface Props {
  onSend: (text: string) => void
  disabled?: boolean
}

export default function ChatInput({ onSend, disabled }: Props) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const submit = () => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const onInput = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }

  return (
    <div className="px-3 pb-3">
      <div className="flex items-end gap-2 bg-white/6 border border-white/10 rounded-2xl px-3 py-2 focus-within:border-accent/40 transition-colors">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onInput={onInput}
          disabled={disabled}
          placeholder={disabled ? 'Waiting for response…' : 'Tell Ableton what to do…'}
          rows={1}
          className="flex-1 bg-transparent resize-none outline-none text-sm text-white/90 placeholder:text-white/25 leading-relaxed max-h-[120px] min-h-[24px] py-0.5 disabled:opacity-50"
        />
        <button
          onClick={submit}
          disabled={!text.trim() || disabled}
          className="shrink-0 w-7 h-7 rounded-xl bg-accent hover:bg-accent-dark disabled:bg-white/10 disabled:cursor-not-allowed text-black disabled:text-white/30 flex items-center justify-center transition-colors"
          aria-label="Send"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <path d="M6 1l5 5-5 5M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
          </svg>
        </button>
      </div>
      <p className="text-[10px] text-white/20 mt-1 px-1">Enter to send · Shift+Enter for new line</p>
    </div>
  )
}
