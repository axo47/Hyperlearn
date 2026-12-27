import { ArrowUp } from "lucide-react";
import { type KeyboardEvent, type Ref, useState } from "react";
import { useText } from "../../text/useText";
import "./Composer.css";

type Props = {
  isThinking: boolean;
  onSend: (question: string) => void;
  /** The field, for the page to give it the focus. */
  ref?: Ref<HTMLTextAreaElement>;
};

export function Composer({ isThinking, onSend, ref }: Props) {
  const text = useText();
  const [draft, setDraft] = useState("");
  const question = draft.trim();
  const canSend = question !== "" && !isThinking;

  function send() {
    if (!canSend) return;
    setDraft("");
    onSend(question);
  }

  function handleKey(event: KeyboardEvent) {
    // During a composition, Enter only confirms the accent or the character.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <form
      className="Composer"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <div className="Composer-grow" data-draft={draft}>
        <textarea
          ref={ref}
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKey}
          placeholder={text.chat.placeholder}
          aria-label={text.chat.placeholder}
          enterKeyHint="send"
        />
      </div>
      <button className="primary Composer-send" aria-label={text.chat.send} disabled={!canSend}>
        <ArrowUp size={20} />
      </button>
    </form>
  );
}
