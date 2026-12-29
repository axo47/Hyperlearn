import { Upload } from "lucide-react";
import { useText } from "../../text/useText";
import { type CodeLanguage, LANGUAGE_NAMES } from "./codeLanguages";
import "./CodeEditor.css";

type Props = {
  code: string;
  language: CodeLanguage;
  note: string | undefined;
  onCodeChange: (code: string) => void;
  onLanguageChange: (language: CodeLanguage) => void;
  onFile: (file?: File) => void;
  onCopy: () => void;
};

export function CodeEditor({ code, language, note, onCodeChange, onLanguageChange, onFile, onCopy }: Props) {
  const text = useText();
  return (
    <div
      className="ToolPage-content CodeEditor"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onFile(event.dataTransfer.files[0]);
      }}
    >
      <div className="ToolPage-row">
        <div className="CodeEditor-languages" role="group" aria-label={text.codeEditor.languages}>
          {LANGUAGE_NAMES.map((name) => (
            <button key={name} type="button" aria-pressed={name === language} onClick={() => onLanguageChange(name)}>
              {name === "Other" ? text.codeEditor.other : name}
            </button>
          ))}
        </div>
        <label className="ToolPage-chip">
          <Upload size={16} /> {text.codeEditor.importFile}
          <input
            type="file"
            className="visually-hidden"
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      <textarea
        aria-label={text.study.code}
        spellCheck={false}
        value={code}
        placeholder={text.codeEditor.placeholder}
        onChange={(event) => onCodeChange(event.target.value)}
      />
      <div className="ToolPage-row">
        <p role="status" className="hint">{note}</p>
        <button className="primary" disabled={!code.trim()} onClick={onCopy}>{text.codeEditor.copy}</button>
      </div>
    </div>
  );
}
