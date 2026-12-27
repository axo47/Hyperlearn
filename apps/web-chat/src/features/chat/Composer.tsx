import { ArrowUp, Mic, Square } from "lucide-react";
import { type KeyboardEvent, type Ref, useLayoutEffect, useRef, useState } from "react";
import { useText } from "../../text/useText";
import "./Composer.css";
import { DictationLine } from "./DictationLine";
import { type LanguageChoice, useDictation } from "./useDictation";

/** What the page gives to its box, whichever the conversation. */
export type BoxProps = {
  /** The field, for the page to give it the focus. */
  ref: Ref<HTMLTextAreaElement>;
  focusField: () => void;
  dictationLanguage: LanguageChoice;
};

type Props = BoxProps & {
  isThinking: boolean;
  onSend: (question: string) => void;
};

export function Composer({ isThinking, onSend, ref, focusField, dictationLanguage }: Props) {
  const text = useText();
  const [draft, setDraft] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const dictation = useDictation(box, setDraft, dictationLanguage);
  const { status, isOn } = dictation;
  const question = draft.trim();
  // The student reads the complete text first.
  const canSend = question !== "" && !isThinking && status === "idle";

  // The last words stay in view when there are more than the field can show.
  useLayoutEffect(() => {
    const field = box.current?.querySelector("textarea");
    if (field && status !== "idle") field.scrollTop = field.scrollHeight;
  }, [draft, status]);

  function send() {
    if (!canSend) return;
    setDraft("");
    onSend(question);
  }

  function handleKey(event: KeyboardEvent) {
    // During a composition, Enter only confirms the accent or the character.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (status === "idle") send();
    else dictation.finish();
  }

  return (
    <div ref={box}>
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
            onChange={(event) => {
              // Its next words would replace what was just typed.
              dictation.drop();
              setDraft(event.target.value);
            }}
            onKeyDown={handleKey}
            placeholder={text.chat.placeholder}
            aria-label={text.chat.placeholder}
            enterKeyHint="send"
          />
        </div>
        {dictation.isSupported && (
          <button
            type="button"
            className={`icon Composer-button ${status === "listening" ? "Composer-listening" : ""}`}
            aria-label={isOn ? text.dictation.stop : text.dictation.start}
            disabled={status === "finishing"}
            onClick={() => {
              // There, Enter ends the dictation, then sends. Here, it would start another one.
              focusField();
              if (isOn) dictation.finish();
              else dictation.start(draft);
            }}
          >
            {isOn ? <Square size={14} fill="currentColor" /> : <Mic size={20} />}
          </button>
        )}
        <button className="primary Composer-button" aria-label={text.chat.send} disabled={!canSend}>
          <ArrowUp size={20} />
        </button>
      </form>
      <DictationLine dictation={dictation} focusField={focusField} />
    </div>
  );
}
