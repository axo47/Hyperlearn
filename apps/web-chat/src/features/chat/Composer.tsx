import { ArrowUp, Mic, Plus, Square, X } from "lucide-react";
import { type KeyboardEvent, type Ref, useLayoutEffect, useRef, useState } from "react";
import { useText } from "../../text/useText";
import { attach } from "./attachments";
import "./Composer.css";
import type { Attachment } from "./conversations";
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
  onSend: (question: string, files?: Attachment[]) => void;
};

export function Composer({ isThinking, onSend, ref, focusField, dictationLanguage }: Props) {
  const text = useText();
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const dictation = useDictation(box, setDraft, dictationLanguage);
  const { status, isOn } = dictation;
  const isIdle = status === "idle";
  const question = draft.trim();
  const canSend = (question !== "" || files.length > 0) && !isThinking;

  // The last words stay in view when there are more than the field can show.
  useLayoutEffect(() => {
    const field = box.current?.querySelector("textarea");
    if (field && !isIdle) field.scrollTop = field.scrollHeight;
  }, [draft, isIdle]);

  function send() {
    // The student reads the complete text first.
    if (!isIdle) return dictation.finish();
    if (!canSend) return;
    // Its last error is not about this question.
    dictation.drop();
    setDraft("");
    if (files.length === 0) return onSend(question);
    setFiles([]);
    onSend(question, files);
  }

  function handleKey(event: KeyboardEvent) {
    // During a composition, Enter only confirms the accent or the character.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <div ref={box}>
      <form
        className="Composer"
        onSubmit={(event) => {
          event.preventDefault();
          focusField();
          send();
        }}
      >
        <button
          type="button"
          className="icon Composer-button"
          aria-label={text.study.attach}
          onClick={() => picker.current?.click()}
        >
          <Plus size={20} />
        </button>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            const chosen = [...(event.target.files ?? [])].map(attach);
            setFiles((before) => [...before, ...chosen]);
            event.target.value = "";
            focusField();
          }}
        />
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
            aria-disabled={status === "finishing"}
            onClick={() => {
              // There, Enter ends the dictation, then sends. Here, it would start another one.
              focusField();
              if (isIdle) dictation.start(draft);
              else dictation.finish();
            }}
          >
            {isOn ? <Square size={14} fill="currentColor" /> : <Mic size={20} />}
          </button>
        )}
        <button
          className="primary Composer-button"
          aria-label={text.chat.send}
          // Grey during a dictation, but not `disabled`: pressing it ends the dictation.
          aria-disabled={!isIdle}
          disabled={isIdle && !canSend}
        >
          <ArrowUp size={20} />
        </button>
      </form>
      {files.length > 0 && (
        <ul className="Composer-files">
          {files.map((file) => (
            <li key={file.id}>
              {file.name}
              <button
                type="button"
                className="icon"
                aria-label={`${text.study.removeFile} ${file.name}`}
                onClick={() => setFiles((all) => all.filter((one) => one !== file))}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <DictationLine dictation={dictation} focusField={focusField} />
    </div>
  );
}
