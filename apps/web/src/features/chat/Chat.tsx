import { FormEvent, useEffect, useRef, useState } from "react";
import type { Conversation } from "../../api/types";

type Props = {
  conv: Conversation;
  busy: boolean;
  onSend: (t: string) => void;
  onThread: (quote: string) => void;
};

export default function Chat({ conv, busy, onSend, onThread }: Props) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [conv.messages.length, busy]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <section className="chat">
      <div className="messages">
        {conv.quote && <blockquote>{conv.quote}</blockquote>}
        {conv.summary && (
          <aside>
            <b>Résumé</b>
            {"\n"}
            {conv.summary}
          </aside>
        )}
        {!conv.messages.length && <p>Pose ta première question.</p>}
        {conv.messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.text}
            <footer>
              <button onClick={() => onThread(m.text)}>Créer un thread</button>
              {m.usage && (
                <span>
                  {m.usage.input_tokens} tokens lus, {m.usage.output_tokens}{" "}
                  générés
                </span>
              )}
            </footer>
          </div>
        ))}
        {busy && <p>Le tuteur réfléchit…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ta question"
        />
        <button disabled={busy}>Envoyer</button>
      </form>
    </section>
  );
}
