import type { Subject } from '../types'

type Props = {
  subjects: Subject[]
  activeId: string
  onSelect: (id: string) => void
  onAddConversation: (subjectId: string) => void
  onAddSubject: () => void
  onRemove: (id: string) => void
}

export default function Sidebar(p: Props) {
  return (
    <nav className="sidebar">
      <h1>Tuteur IA</h1>
      {p.subjects.map((s) => (
        <details key={s.id} open style={{ '--accent': s.color } as React.CSSProperties}>
          <summary>{s.name}</summary>
          <ul>
            {s.conversations.map((c) => (
              <li key={c.id} className={c.id === p.activeId ? 'active' : ''}>
                <button onClick={() => p.onSelect(c.id)}>{c.title}</button>
                <button aria-label={`Supprimer ${c.title}`} onClick={() => p.onRemove(c.id)}>×</button>
              </li>
            ))}
          </ul>
          <button className="add" onClick={() => p.onAddConversation(s.id)}>+ Conversation</button>
        </details>
      ))}
      <button className="add" onClick={p.onAddSubject}>+ Matière</button>
    </nav>
  )
}
