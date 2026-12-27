import { KeyboardEvent, useEffect, useRef, useState } from 'react'
import type { Conversation } from '../types'

type Props = { conv: Conversation; busy: boolean; onSend: (t: string) => void; onClear: () => void }

export default function Terminal({ conv, busy, onSend, onClear }: Props) {
  const [text, setText] = useState('')
  const [back, setBack] = useState(0)
  const end = useRef<HTMLDivElement>(null)
  const past = conv.messages.filter((m) => m.role === 'user').map((m) => m.text)
  useEffect(() => { end.current?.scrollIntoView() }, [conv.messages.length, busy])

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.key === 'ArrowUp' && (!text || back)) || (e.key === 'ArrowDown' && back)) {
      e.preventDefault()
      const n = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? 1 : -1)))
      setBack(n)
      setText(n ? past[past.length - n] : '')
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const cmd = text.trim()
      if (!cmd || busy) return
      if (cmd === 'clear') onClear()
      else onSend(text)
      setText('')
      setBack(0)
    }
  }

  return (
    <main className="terminal">
      <p>Enter envoie, Shift+Enter change de ligne, ↑ rappelle, « clear » efface.</p>
      {conv.messages.map((m, i) => (
        <pre key={i} className={m.role}>{m.role === 'user' ? '$ ' : ''}{m.text}</pre>
      ))}
      {busy && <pre>…</pre>}
      <label>
        $
        <textarea autoFocus spellCheck={false} aria-label="Commande" value={text}
          rows={text.split('\n').length}
          onChange={(e) => { setText(e.target.value); setBack(0) }} onKeyDown={onKey} />
      </label>
      <div ref={end} />
    </main>
  )
}
