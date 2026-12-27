import { useEffect, useState } from "react";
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
    <main className="tool">
      <h1>Tableau blanc</h1>
      <Board actions={script.slice(0, state.index + 1).flatMap((s) => s.draw ?? [])} />
      <p aria-live="polite">{step?.say ?? "Appuie sur Jouer pour commencer la leçon."}</p>
      {step?.ask && !state.playing && <details><summary>Indice</summary>{step.ask.hint}</details>}
      <button className="primary" onClick={state.playing ? player.pause : player.play}>
        {state.playing ? "Pause" : step?.ask ? "Continuer" : "Jouer"}
      </button>
      <label><input type="checkbox" onChange={(e) => speaker.setVoice(e.target.checked)} /> Voix</label>
    </main>
  );
}

const LANGUAGES = { Python: ["py"], Java: ["java"], "C++": ["cpp", "cc", "h", "hpp"] };

export function CodePage() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("Python");
  const [note, setNote] = useState("");

  async function open(file?: File) {
    if (!file) return;
    const extension = file.name.split(".").pop()!.toLowerCase();
    const found = Object.entries(LANGUAGES).find(([, list]) => list.includes(extension));
    if (!found || file.size > 200_000) return setNote("Fichier Python, Java ou C++ de 200 Ko au maximum.");
    const content = await file.text();
    if (code.trim() && !confirm("Remplacer le code ?")) return;
    setCode(content);
    setLanguage(found[0]);
    setNote(file.name);
  }

  return (
    <main className="tool" onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
      <h1>Code</h1>
      <select aria-label="Langage" value={language} onChange={(e) => setLanguage(e.target.value)}>
        {Object.keys(LANGUAGES).map((name) => <option key={name}>{name}</option>)}
      </select>
      <label>Dépose un fichier sur la page, ou choisis-le :{" "}
        <input type="file" onChange={(e) => { open(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <p role="status">{note}</p>
      <textarea aria-label="Code" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} />
      <button className="primary" disabled={!code.trim()} onClick={() =>
        navigator.clipboard.writeText(`Explique ou corrige ce code ${language} :\n${code}`)
          .then(() => setNote("Copié. Colle-le dans une conversation."), () => setNote("Copie impossible."))}>
        Copier pour le tuteur
      </button>
    </main>
  );
}

export function DocumentsPage() {
  const [file, setFile] = useState<{ name: string; url: string }>();
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  return (
    <main className="tool">
      <h1>PDF</h1>
      <input type="file" accept="application/pdf" aria-label="Choisir un PDF" onChange={(e) => {
        const chosen = e.target.files?.[0];
        if (chosen) setFile({ name: chosen.name, url: URL.createObjectURL(chosen) });
      }} />
      {file ? <iframe title={file.name} src={file.url} /> : <p>Le PDF reste sur ton ordinateur.</p>}
    </main>
  );
}
