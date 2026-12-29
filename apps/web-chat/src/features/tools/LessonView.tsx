import { useText } from "../../text/useText";
import Board from "../../whiteboard/Board";
import type { Step } from "../../whiteboard/types";
import "./LessonView.css";

type Props = {
  script: Step[];
  index: number;
  playing: boolean;
  onToggle: () => void;
  onVoiceChange: (enabled: boolean) => void;
};

export function LessonView({ script, index, playing, onToggle, onVoiceChange }: Props) {
  const text = useText();
  const step = script[index];
  const playLabel = playing ? text.lesson.pause : step?.ask ? text.lesson.resume : text.lesson.play;
  return (
    <div className="ToolPage-content">
      <div className="LessonView-board">
        <Board actions={script.slice(0, index + 1).flatMap((each) => each.draw ?? [])} />
        <progress max={script.length} value={index + 1} aria-label={text.lesson.progress} />
      </div>
      <p className="LessonView-sentence" key={index} aria-live="polite">{step?.say ?? text.lesson.intro}</p>
      {step?.ask && !playing && <details><summary>{text.lesson.hint}</summary>{step.ask.hint}</details>}
      <div className="ToolPage-row">
        <button className="primary" onClick={onToggle}>{playLabel}</button>
        <label className="ToolPage-chip">
          <input type="checkbox" onChange={(event) => onVoiceChange(event.target.checked)} /> {text.lesson.voice}
        </label>
      </div>
    </div>
  );
}
