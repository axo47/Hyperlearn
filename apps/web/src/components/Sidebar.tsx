import AccountMenu from "../features/auth/AccountMenu";
import type { Subject } from "../api/types";

type Props = {
  subjects: Subject[];
  activeId: string;
  onSelect: (id: string) => void;
  onAddConversation: (subjectId: string) => void;
  onAddSubject: () => void;
  onRemove: (id: string) => void;
};

export default function Sidebar(p: Props) {
  return (
    <nav className="sidebar">
      <h1>Tuteur IA</h1>
      {p.subjects.map((s) => (
        <details
          key={s.id}
          open
          style={{ "--accent": s.color } as React.CSSProperties}
        >
          <summary>{s.name}</summary>
          <ul>
            {s.conversations
              .filter((c) => !c.parentId)
              .flatMap((root) => [
                root,
                ...s.conversations.filter((c) => c.parentId === root.id),
              ])
              .map((c) => (
                <li
                  key={c.id}
                  className={`${c.id === p.activeId ? "active" : ""} ${c.parentId ? "thread" : ""}`}
                >
                  <button onClick={() => p.onSelect(c.id)}>
                    {c.title} <small>{c.tag}</small>
                  </button>
                  <button
                    aria-label={`Supprimer ${c.title}`}
                    onClick={() => p.onRemove(c.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
          </ul>
          <button className="add" onClick={() => p.onAddConversation(s.id)}>
            + Conversation
          </button>
        </details>
      ))}
      <button className="add" onClick={p.onAddSubject}>
        + Matière
      </button>
      <AccountMenu />
    </nav>
  );
}
