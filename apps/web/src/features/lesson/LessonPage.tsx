import { useEffect, useState } from "react";
import Board from "../../whiteboard/Board";
import { createPlayer } from "../../whiteboard/player";
import { createSpeaker } from "../../whiteboard/speech";
import { script } from "./script";

export default function LessonPage({ busy, onSend }: { busy: boolean; onSend: (t: string) => void }) {
  const [state, setState] = useState({ index: -1, playing: false });
  const [{ player, speaker }] = useState(() => {
    const speaker = createSpeaker();
    const draw = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));
    return { speaker, player: createPlayer(script, { ...speaker, draw }, setState) };
  });

  useEffect(() => player.pause, [player]);

  const step = script[state.index];
  const waiting = !state.playing;
  return (
    <>
      <Board actions={script.slice(0, state.index + 1).flatMap((s) => s.draw ?? [])} />
      <p aria-live="polite">{step?.say ?? "Appuie sur Jouer pour commencer la leçon."}</p>
      {step?.ask && waiting && <details><summary>Indice</summary>{step.ask.hint}</details>}
      <button className="primary" onClick={state.playing ? player.pause : player.play}>
        {state.playing ? "Pause" : step?.ask ? "Continuer" : "Jouer"}
      </button>
      <label><input type="checkbox" style={{ width: "auto" }}
        onChange={(e) => speaker.setVoice(e.target.checked)} /> Voix (dès la prochaine phrase)</label>
      <button disabled={busy || !step} onClick={() => {
        player.pause();
        onSend(`Question sur la leçon, à « ${step.say} » : peux-tu réexpliquer ?`);
      }}>Je n’ai pas compris</button>
    </>
  );
}
