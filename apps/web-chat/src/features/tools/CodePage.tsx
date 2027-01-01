import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useText } from "../../text/useText";
import { CodeEditor } from "./CodeEditor";
import { type CodeLanguage, detectLanguage } from "./codeLanguages";

type Draft = { code: string; language: CodeLanguage };
/** Kept as a key rather than a sentence, so that it follows the language of the app. */
type Note = "tooBig" | "notText" | "copied" | "copyFailed" | { fileName: string };

// Kept while the page is open, so that changing tabs does not lose the code.
const drafts = new Map<string, Draft>();

export function CodePage() {
  const text = useText();
  const [search] = useSearchParams();
  const subjectId = search.get("subject") ?? "";
  const [draft, setDraft] = useState<Draft>(() => drafts.get(subjectId) ?? { code: "", language: "Python" });
  const [note, setNote] = useState<Note>();
  useEffect(() => void drafts.set(subjectId, draft), [subjectId, draft]);

  async function openFile(file?: File) {
    if (!file) return;
    if (file.size > 200_000) return setNote("tooBig");
    const content = await file.text();
    if (content.includes("\0")) return setNote("notText");
    if (draft.code.trim() && !confirm(text.codeEditor.replace)) return;
    setDraft({ code: content, language: detectLanguage(file.name) });
    setNote({ fileName: file.name });
  }

  function copyForTutor() {
    const language = draft.language === "Other" ? text.codeEditor.other : draft.language;
    navigator.clipboard
      .writeText(text.codeEditor.prompt(language, draft.code))
      .then(() => setNote("copied"), () => setNote("copyFailed"));
  }

  return (
    <CodeEditor
      code={draft.code}
      language={draft.language}
      note={typeof note === "object" ? note.fileName : note && text.codeEditor[note]}
      onCodeChange={(code) => setDraft({ ...draft, code })}
      onLanguageChange={(language) => setDraft({ ...draft, language })}
      onFile={openFile}
      onCopy={copyForTutor}
    />
  );
}
