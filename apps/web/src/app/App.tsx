import { useEffect, useState } from "react";
import {
  Conversation,
  Message,
  MODELS,
  Pdf,
  Subject,
  TAGS,
} from "../api/types";
import { initialSubjects, newConv } from "../api/data";
import { askTutor, summarize } from "../api/client";
import Sidebar from "../components/Sidebar";
import Chat from "../features/chat/Chat";
import Login from "../features/auth/Login";
import { Code, Pdfs, Live } from "../components/Panels";

const KEY = "tuteur-v2";
const load = (): Subject[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") ?? initialSubjects;
  } catch {
    return initialSubjects;
  }
};
const PANELS = ["Aucun", "Code", "PDF", "Live"];

export default function App() {
  const [logged, setLogged] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>(load);
  const [activeId, setActiveId] = useState(
    () => subjects[0]?.conversations[0]?.id ?? "",
  );
  const [model, setModel] = useState(MODELS[0].id);
  const [panels, setPanels] = useState<Record<string, string>>({});
  const [pdfs, setPdfs] = useState<Record<string, Pdf[]>>({});
  const [pending, setPending] = useState<string[]>([]);

  useEffect(
    () => localStorage.setItem(KEY, JSON.stringify(subjects)),
    [subjects],
  );

  if (!logged) return <Login onDone={() => setLogged(true)} />;

  const subject = subjects.find((s) =>
    s.conversations.some((c) => c.id === activeId),
  );
  const conv = subject?.conversations.find((c) => c.id === activeId);

  const patch = (id: string, fn: (c: Conversation) => Partial<Conversation>) =>
    setSubjects((all) =>
      all.map((s) => ({
        ...s,
        conversations: s.conversations.map((c) =>
          c.id === id ? { ...c, ...fn(c) } : c,
        ),
      })),
    );

  const add = (subjectId: string, c: Conversation) => {
    setSubjects((all) =>
      all.map((s) =>
        s.id === subjectId
          ? { ...s, conversations: [...s.conversations, c] }
          : s,
      ),
    );
    setActiveId(c.id);
  };

  async function run(id: string, task: () => Promise<void>) {
    setPending((p) => [...p, id]);
    try {
      await task();
    } catch {
      alert("Le serveur n’a pas répondu. Réessaie.");
    }
    setPending((p) => p.filter((x) => x !== id));
  }

  function send(text: string) {
    if (!subject || !conv || pending.includes(conv.id)) return;
    const { id, quote } = conv;
    const history: Message[] = [...conv.messages, { role: "user", text }];
    patch(id, () => ({ messages: history }));
    run(id, async () => {
      const r = await askTutor(model, subject.name, history, quote);
      patch(id, (c) => ({
        messages: [...c.messages, { role: "tutor", ...r }],
      }));
    });
  }

  const ask = (label: string) => prompt(label)?.trim();

  const panel = conv
    ? (panels[conv.id] ?? (subject!.id === "log" ? "Code" : "Aucun"))
    : "Aucun";
  const busy = !!conv && pending.includes(conv.id);

  return (
    <div
      className="app"
      style={{ "--accent": subject?.color } as React.CSSProperties}
    >
      <Sidebar
        subjects={subjects}
        activeId={activeId}
        onSelect={setActiveId}
        onAddConversation={(sid) => {
          const t = ask("Nom de la conversation ?");
          if (t) add(sid, newConv(t));
        }}
        onAddSubject={() => {
          const name = ask("Nom de la matière ?");
          if (!name) return;
          const c = newConv("Cours 1");
          setSubjects((all) => [
            ...all,
            {
              id: crypto.randomUUID(),
              name,
              color: "#c2410c",
              conversations: [c],
            },
          ]);
          setActiveId(c.id);
        }}
        onRemove={(id) =>
          confirm("Supprimer cette conversation et ses threads ?") &&
          setSubjects((all) =>
            all.map((s) => ({
              ...s,
              conversations: s.conversations.filter(
                (c) => c.id !== id && c.parentId !== id,
              ),
            })),
          )
        }
      />
      {!subject || !conv ? (
        <main className="empty">Choisis ou crée une conversation.</main>
      ) : (
        <main className="work">
          <header>
            <h2>{conv.title}</h2>
            <select
              aria-label="Catégorie"
              value={conv.tag}
              onChange={(e) => patch(conv.id, () => ({ tag: e.target.value }))}
            >
              {TAGS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select
              aria-label="Modèle"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <div className="seg" role="group" aria-label="Panneau de droite">
              {PANELS.map((p) => (
                <button
                  key={p}
                  className={p === panel ? "on" : ""}
                  onClick={() => setPanels({ ...panels, [conv.id]: p })}
                >
                  {p === "Aucun" ? "Chat seul" : p}
                </button>
              ))}
            </div>
            <button
              className="primary"
              disabled={busy || !conv.messages.length}
              onClick={() =>
                run(conv.id, async () => {
                  const { text } = await summarize(model, conv.messages);
                  patch(conv.id, () => ({ summary: text }));
                })
              }
            >
              Résumer
            </button>
          </header>
          <div className={panel === "Aucun" ? "split solo" : "split"}>
            <Chat
              key={conv.id}
              conv={conv}
              busy={busy}
              onSend={send}
              onThread={(quote) => {
                const t = ask("Sur quel point porte le thread ?");
                if (t)
                  add(
                    subject.id,
                    newConv(t, {
                      parentId: conv.parentId ?? conv.id,
                      quote,
                      tag: conv.tag,
                    }),
                  );
              }}
            />
            {panel === "Code" && (
              <Code key={conv.id} busy={busy} onSend={send} />
            )}
            {panel === "PDF" && (
              <Pdfs
                key={subject.id}
                files={pdfs[subject.id] ?? []}
                onAdd={(f) =>
                  setPdfs((p) => ({
                    ...p,
                    [subject.id]: [...(p[subject.id] ?? []), f],
                  }))
                }
              />
            )}
            {panel === "Live" && <Live busy={busy} onSend={send} />}
          </div>
        </main>
      )}
    </div>
  );
}
