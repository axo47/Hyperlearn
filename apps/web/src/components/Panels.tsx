import { useState } from "react";
import LessonPage from "../features/lesson/LessonPage";
import type { Pdf } from "../api/types";

type SendProps = { busy: boolean; onSend: (t: string) => void };

const LANGS = [
  { name: "Python", ext: ["py"], hint: "# Écris ton code Python ici" },
  { name: "Java", ext: ["java"], hint: "// Écris ton code Java ici" },
  {
    name: "C++",
    ext: ["cpp", "cc", "cxx", "h", "hpp"],
    hint: "// Écris ton code C++ ici",
  },
];

export function Code({ busy, onSend }: SendProps) {
  const [code, setCode] = useState("");
  const [lang, setLang] = useState(LANGS[0]);
  const [file, setFile] = useState("");
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");

  async function open(f?: File) {
    if (!f) return;
    const found = LANGS.find((l) =>
      l.ext.includes(f.name.split(".").pop()!.toLowerCase()),
    );
    if (!found) return setError("Choisis un fichier Python, Java ou C++.");
    if (f.size > 200_000)
      return setError("Fichier trop gros (maximum 200 Ko).");
    const content = await f.text();
    if (code.trim() && !confirm("Remplacer le code dans l’éditeur ?")) return;
    setCode(content);
    setLang(found);
    setFile(f.name);
    setError("");
  }

  return (
    <section
      className={over ? "panel code over" : "panel code"}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        open(e.dataTransfer.files[0]);
      }}
    >
      <div className="seg">
        {LANGS.map((l) => (
          <button
            key={l.name}
            className={l === lang ? "on" : ""}
            onClick={() => setLang(l)}
          >
            {l.name}
          </button>
        ))}
      </div>
      <label className="drop">
        {file || "Dépose un fichier de code ici, ou clique pour choisir"}
        <input
          type="file"
          hidden
          accept=".py,.java,.cpp,.cc,.cxx,.h,.hpp"
          onChange={(e) => {
            open(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <textarea
        aria-label="Éditeur de code"
        spellCheck={false}
        value={code}
        placeholder={lang.hint}
        onChange={(e) => setCode(e.target.value)}
      />
      <button
        className="primary"
        disabled={busy || !code.trim()}
        onClick={() =>
          onSend(`Explique ou corrige ce code ${lang.name} :\n${code}`)
        }
      >
        Envoyer au tuteur
      </button>
    </section>
  );
}

export function Pdfs({
  files,
  onAdd,
}: {
  files: Pdf[];
  onAdd: (f: Pdf) => void;
}) {
  const [url, setUrl] = useState(files[0]?.url);
  return (
    <section className="panel">
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const pdf = { name: f.name, url: URL.createObjectURL(f) };
          onAdd(pdf);
          setUrl(pdf.url);
        }}
      />
      <div>
        {files.map((f) => (
          <button key={f.url} onClick={() => setUrl(f.url)}>
            {f.name}
          </button>
        ))}
      </div>
      {url ? (
        <iframe title="PDF" src={url} />
      ) : (
        <p>Ajoute un PDF pour cette matière.</p>
      )}
    </section>
  );
}

export function Live({ busy, onSend }: SendProps) {
  const [video, setVideo] = useState("");
  return (
    <section className="panel">
      <label>Vidéo : <input type="file" accept="video/*" onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) setVideo(URL.createObjectURL(f));
      }} /></label>
      {video ? <video src={video} controls /> : <LessonPage busy={busy} onSend={onSend} />}
    </section>
  );
}
