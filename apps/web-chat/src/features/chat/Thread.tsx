import { MessagesSquare } from "lucide-react";
import { useState } from "react";
import { useText } from "../../text/useText";
import type { Message as MessageData } from "./conversations";
import { Message } from "./Message";

type Props = { question: MessageData; isThinking: boolean; onReply: (text: string) => void };

export function Thread({ question, isThinking, onReply }: Props) {
  const text = useText();
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const replies = question.replies ?? [];
  return (
    <div className="Thread">
      <button type="button" className="Thread-toggle" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <MessagesSquare size={14} />
        {replies.length ? text.study.thread(replies.length) : text.study.startThread}
      </button>
      {isOpen && (
        <div className="Thread-body">
          {replies.map((reply) => (
            <Message key={reply.id} message={reply} />
          ))}
          {isThinking && <p className="hint">{text.chat.thinking}</p>}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim() || isThinking) return;
              onReply(draft.trim());
              setDraft("");
            }}
          >
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={text.study.reply} aria-label={text.study.reply} />
            <button className="primary" disabled={!draft.trim() || isThinking}>{text.chat.send}</button>
          </form>
        </div>
      )}
    </div>
  );
}
