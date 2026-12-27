import { useEffect, useState } from "react";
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

// Exemple : le backend pourra fournir ces étapes (et à quelle seconde de la vidéo elles vont)
const STEPS = [
  { at: 0, eq: "2x + 3 = 11", say: "On part de l’équation. On veut isoler x." },
  { at: 10, eq: "2x = 8", say: "On enlève 3 des deux côtés." },
  { at: 20, eq: "x = 4", say: "On divise les deux côtés par 2." },
];

export function Live({ busy, onSend }: SendProps) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(false);
  const [video, setVideo] = useState("");
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!playing || video) return;
    const t = setTimeout(() => {
      if (step < STEPS.length - 1) setStep(step + 1);
      else setPlaying(false);
    }, 4000);
    return () => clearTimeout(t);
  }, [playing, step, video]);

  useEffect(() => {
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(STEPS[step].say);
    u.lang = "fr-CA";
    speechSynthesis.speak(u);
    return () => speechSynthesis.cancel();
  }, [voice, step]);

  return (
    <section className="panel">
      <label>
        Vidéo :{" "}
        <input
          type="file"
          accept="video/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setVideo(URL.createObjectURL(f));
          }}
        />
      </label>
      {video ? (
        <video
          src={video}
          controls
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            setTime(Math.floor(t));
            setStep(STEPS.reduce((n, s, i) => (t >= s.at ? i : n), 0));
          }}
        />
      ) : (
        <>
          <div className="anim" key={step}>
            {STEPS[step].eq}
          </div>
          <button
            onClick={() => {
              if (!playing && step === STEPS.length - 1) setStep(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Jouer l’animation"}
          </button>
        </>
      )}
      <p aria-live="polite">{STEPS[step].say}</p>
      <label>
        <input
          type="checkbox"
          checked={voice}
          onChange={(e) => setVoice(e.target.checked)}
        />{" "}
        Lire à voix haute
      </label>
      <button
        disabled={busy}
        onClick={() =>
          onSend(
            video
              ? `Explique le passage à ${time} s de la vidéo.`
              : `Explique l’étape « ${STEPS[step].eq} ».`,
          )
        }
      >
        Expliquer ce moment
      </button>
    </section>
  );
}
