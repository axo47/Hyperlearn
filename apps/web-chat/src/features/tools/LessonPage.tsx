import { useEffect, useState } from "react";
import { useText } from "../../text/useText";
import { createPlayer } from "../../whiteboard/player";
import { createSpeaker } from "../../whiteboard/speech";
import { LessonView } from "./LessonView";
import { createScript } from "./script";

export function LessonPage() {
  const text = useText();
  // A new language starts the lesson again, with its sentences and its voice.
  return <Lesson key={text.languageName} />;
}

function Lesson() {
  const text = useText();
  const [state, setState] = useState({ index: -1, playing: false });
  const [{ script, player, speaker }] = useState(() => {
    const script = createScript(text);
    const speaker = createSpeaker(text.lesson.speechLocale);
    const draw = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));
    return { script, speaker, player: createPlayer(script, { ...speaker, draw }, setState) };
  });
  useEffect(() => player.pause, [player]);

  return (
    <LessonView
      script={script}
      index={state.index}
      playing={state.playing}
      onToggle={state.playing ? player.pause : player.play}
      onVoiceChange={speaker.setVoice}
    />
  );
}
