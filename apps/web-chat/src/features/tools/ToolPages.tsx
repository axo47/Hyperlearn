import { Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Board from "../../whiteboard/Board";
import { createPlayer } from "../../whiteboard/player";
import { createSpeaker } from "../../whiteboard/speech";
import { script } from "./script";
import "./tools.css";

export function LessonPage() {
  const [state, setState] = useState({ index: -1, playing: false });
  const [{ player, speaker }] = useState(() => {
    const speaker = createSpeaker();
    const draw = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));
    return { speaker, player: createPlayer(script, { ...speaker, draw }, setState) };
  });
  useEffect(() => player.pause, [player]);
  const step = script[state.index];
  return (
    <div className="tool">
      <div className="board-card">
        <Board actions={script.slice(0, state.index + 1).flatMap((s) => s.draw ?? [])} />
        <progress max={script.length} value={state.index + 1} aria-label="Progression de la leçon" />
      </div>
      <p className="lesson-say" key={state.index} aria-live="polite">{step?.say ?? "Appuie sur Jouer pour commencer la leçon."}</p>
      {step?.ask && !state.playing && <details><summary>Indice</summary>{step.ask.hint}</details>}
      <div className="tool-row">
        <button className="primary" onClick={state.playing ? player.pause : player.play}>
          {state.playing ? "Pause" : step?.ask ? "Continuer" : "Jouer"}
        </button>
        <label className="chip"><input type="checkbox" onChange={(e) => speaker.setVoice(e.target.checked)} /> Voix</label>
      </div>
    </div>
  );
}

const LANGUAGES: Record<string, string[]> = { "C++": ["cpp", "cc", "h", "hpp"], Java: ["java"], Python: ["py"], Autre: [] };

// Kept while the page is open, so that changing tabs does not lose the code.
const drafts = new Map<string, { code: string; language: string }>();

export function CodePage() {
  const [search] = useSearchParams();
  const key = search.get("subject") ?? "";
  const [{ code, language }, setDraft] = useState(() => drafts.get(key) ?? { code: "", language: "Python" });
  const [note, setNote] = useState("");
  useEffect(() => void drafts.set(key, { code, language }), [key, code, language]);

  async function open(file?: File) {
    if (!file) return;
    if (file.size > 200_000) return setNote("Fichier de 200 Ko au maximum.");
    const content = await file.text();
    if (content.includes("\0")) return setNote("Ce fichier n’est pas un fichier texte.");
    if (code.trim() && !confirm("Remplacer le code ?")) return;
    const extension = file.name.split(".").pop()!.toLowerCase();
    const found = Object.keys(LANGUAGES).find((name) => LANGUAGES[name]!.includes(extension));
    setDraft({ code: content, language: found ?? "Autre" });
    setNote(file.name);
  }

  return (
    <div className="tool" onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
      <div className="tool-row">
        <div className="segmented" role="group" aria-label="Langage">
          {Object.keys(LANGUAGES).map((name) => (
            <button key={name} type="button" aria-pressed={name === language}
              onClick={() => setDraft({ code, language: name })}>{name}</button>
          ))}
        </div>
        <label className="chip">
          <Upload size={16} /> Importer un fichier
          <input type="file" className="visually-hidden" onChange={(e) => { open(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      <textarea aria-label="Code" spellCheck={false} value={code} placeholder="Écris ou colle ton code, ou dépose un fichier ici."
        onChange={(e) => setDraft({ code: e.target.value, language })} />
      <div className="tool-row">
        <p role="status" className="hint">{note}</p>
        <button className="primary" disabled={!code.trim()} onClick={() =>
          navigator.clipboard.writeText(`Explique ou corrige ce code (${language}) :\n${code}`)
            .then(() => setNote("Copié. Colle-le dans une conversation."), () => setNote("Copie impossible."))}>
          Copier pour le tuteur
        </button>
      </div>
    </div>
  );
}
