import { useEffect, useState } from 'react'
import type { Pdf } from '../types'

type SendProps = { busy: boolean; onSend: (t: string) => void }

export function Code({ busy, onSend }: SendProps) {
  const [code, setCode] = useState('')
  return (
    <section className="panel code">
      <textarea aria-label="Éditeur de code" spellCheck={false} value={code}
        placeholder="Écris ton code ici" onChange={(e) => setCode(e.target.value)} />
      <button disabled={busy || !code.trim()}
        onClick={() => onSend('Explique ou corrige ce code :\n' + code)}>Envoyer au tuteur</button>
    </section>
  )
}

export function Pdfs({ files, onAdd }: { files: Pdf[]; onAdd: (f: Pdf) => void }) {
  const [url, setUrl] = useState(files[0]?.url)
  return (
    <section className="panel">
      <input type="file" accept="application/pdf" onChange={(e) => {
        const f = e.target.files?.[0]
        if (!f) return
        const pdf = { name: f.name, url: URL.createObjectURL(f) }
        onAdd(pdf)
        setUrl(pdf.url)
      }} />
      <div>{files.map((f) => <button key={f.url} onClick={() => setUrl(f.url)}>{f.name}</button>)}</div>
      {url ? <iframe title="PDF" src={url} /> : <p>Ajoute un PDF pour cette matière.</p>}
    </section>
  )
}

// Exemple : le backend pourra fournir ces étapes (et à quelle seconde de la vidéo elles vont)
const STEPS = [
  { at: 0, eq: '2x + 3 = 11', say: 'On part de l’équation. On veut isoler x.' },
  { at: 10, eq: '2x = 8', say: 'On enlève 3 des deux côtés.' },
  { at: 20, eq: 'x = 4', say: 'On divise les deux côtés par 2.' },
]

export function Live({ busy, onSend }: SendProps) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [voice, setVoice] = useState(false)
  const [video, setVideo] = useState('')
  const [time, setTime] = useState(0)

  useEffect(() => {
    if (!playing || video) return
    const t = setTimeout(() => {
      if (step < STEPS.length - 1) setStep(step + 1)
      else setPlaying(false)
    }, 4000)
    return () => clearTimeout(t)
  }, [playing, step, video])

  useEffect(() => {
    if (!voice) return
    const u = new SpeechSynthesisUtterance(STEPS[step].say)
    u.lang = 'fr-CA'
    speechSynthesis.speak(u)
    return () => speechSynthesis.cancel()
  }, [voice, step])

  return (
    <section className="panel">
      <label>Vidéo : <input type="file" accept="video/*" onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) setVideo(URL.createObjectURL(f))
      }} /></label>
      {video ? (
        <video src={video} controls onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime
          setTime(Math.floor(t))
          setStep(STEPS.reduce((n, s, i) => (t >= s.at ? i : n), 0))
        }} />
      ) : (
        <>
          <div className="anim" key={step}>{STEPS[step].eq}</div>
          <button onClick={() => {
            if (!playing && step === STEPS.length - 1) setStep(0)
            setPlaying(!playing)
          }}>{playing ? 'Pause' : 'Jouer l’animation'}</button>
        </>
      )}
      <p aria-live="polite">{STEPS[step].say}</p>
      <label><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Lire à voix haute</label>
      <button disabled={busy} onClick={() => onSend(video
        ? `Explique le passage à ${time} s de la vidéo.`
        : `Explique l’étape « ${STEPS[step].eq} ».`)}>Expliquer ce moment</button>
    </section>
  )
}
