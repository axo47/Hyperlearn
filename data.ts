import { useEffect, useState } from 'react'
import type { Message, Subject } from './types'
import { initialSubjects, newConv } from './data'
import { askTutor } from './api'
import Sidebar from './components/Sidebar'
import Chat from './components/Chat'
import Terminal from './components/Terminal'

const KEY = 'tuteur-subjects'
const load = (): Subject[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? initialSubjects
  } catch {
    return initialSubjects
  }
}

export default function App() {
  const [subjects, setSubjects] = useState<Subject[]>(load)
  const [activeId, setActiveId] = useState(() => subjects[0]?.conversations[0]?.id ?? '')
  const [pending, setPending] = useState<string[]>([])

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(subjects)), [subjects])

  const subject = subjects.find((s) => s.conversations.some((c) => c.id === activeId))
  const conv = subject?.conversations.find((c) => c.id === activeId)

  const setMessages = (id: string, fn: (m: Message[]) => Message[]) =>
    setSubjects((all) => all.map((s) => ({
      ...s,
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, messages: fn(c.messages) } : c),
    })))

  async function send(text: string) {
    if (!subject || !conv || pending.includes(conv.id)) return
    const id = conv.id
    const history: Message[] = [...conv.messages, { role: 'user', text }]
    setMessages(id, () => history)
    setPending((p) => [...p, id])
    let reply: string
    try {
      reply = await askTutor(subject.name, history)
    } catch {
      reply = 'Le tuteur n’a pas répondu. Renvoie ton message.'
    }
    setMessages(id, (m) => [...m, { role: 'tutor', text: reply }])
    setPending((p) => p.filter((x) => x !== id))
  }

  function addConversation(subjectId: string) {
    const title = prompt('Nom de la conversation ?')?.trim()
    if (!title) return
    const c = newConv(title)
    setSubjects((all) => all.map((s) =>
      s.id === subjectId ? { ...s, conversations: [...s.conversations, c] } : s))
    setActiveId(c.id)
  }

  function addSubject() {
    const name = prompt('Nom de la matière ?')?.trim()
    if (!name) return
    const c = newConv('Cours 1')
    setSubjects((all) => [...all,
      { id: crypto.randomUUID(), name, color: '#c2410c', mode: 'chat', conversations: [c] }])
    setActiveId(c.id)
  }

  function removeConversation(id: string) {
    if (!confirm('Supprimer cette conversation ?')) return
    setSubjects((all) => all.map((s) =>
      ({ ...s, conversations: s.conversations.filter((c) => c.id !== id) })))
  }

  const busy = !!conv && pending.includes(conv.id)

  return (
    <div className="app" style={{ '--accent': subject?.color } as React.CSSProperties}>
      <Sidebar subjects={subjects} activeId={activeId} onSelect={setActiveId}
        onAddConversation={addConversation} onAddSubject={addSubject}
        onRemove={removeConversation} />
      {!subject || !conv ? (
        <main className="empty">Choisis ou crée une conversation.</main>
      ) : subject.mode === 'terminal' ? (
        <Terminal key={conv.id} conv={conv} busy={busy} onSend={send}
          onClear={() => setMessages(conv.id, () => [])} />
      ) : (
        <Chat key={conv.id} subject={subject.name} conv={conv} busy={busy} onSend={send} />
      )}
    </div>
  )
}
