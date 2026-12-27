import { ErrorMessage } from "../../components/ErrorMessage";
import { listLanguages, useLanguage, useText } from "../../text/useText";
import type { Dictation } from "./useDictation";

type Props = { dictation: Dictation; focusField: () => void };

/** What dictation has to say, under the box. Its place stays there for screen readers, which announce a change. */
export function DictationLine({ dictation, focusField }: Props) {
  const text = useText().dictation;
  const names = new Intl.DisplayNames(useLanguage(), { type: "language" });
  const nameOf = (language: string) => names.of(language) ?? language;
  const { status, isOn, language, error, changeLanguage } = dictation;
  return (
    <div className="hint DictationLine">
      <span role="status">
        {status === "waiting" && text.waiting}
        {status === "listening" && text.listening(nameOf(language))}
        {/* Already while the browser asks: the student must know before accepting. */}
        {isOn && ` ${text.privacy}`}
      </span>
      {isOn &&
        listLanguages()
          .filter((other) => other.language !== language)
          .map((other) => (
            <button
              key={other.language}
              type="button"
              onClick={() => {
                changeLanguage(other.language);
                // There, Enter finishes. Here, it would change the language back.
                focusField();
              }}
            >
              {text.speak(nameOf(other.language))}
            </button>
          ))}
      <ErrorMessage code={error} />
    </div>
  );
}
