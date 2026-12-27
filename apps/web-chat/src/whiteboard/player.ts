// Sans React. Une étape finit quand la voix ET le dessin ont fini.
import type { Step } from "./types";

export type PlayerState = { index: number; playing: boolean };
type Deps = { say: (s: Step) => Promise<void>; draw: (s: Step) => Promise<void>; stop: () => void };

export function createPlayer(steps: Step[], deps: Deps, onChange: (s: PlayerState) => void) {
  let index = -1, playing = false, finished = true, run = 0;
  const emit = () => onChange({ index, playing });

  async function play() {
    if (playing) return;
    const mine = ++run;
    playing = true;
    if (finished) index = index >= steps.length - 1 ? 0 : index + 1;
    while (mine === run) {
      finished = false;
      emit();
      await Promise.all([deps.say(steps[index]!), deps.draw(steps[index]!)]);
      if (mine !== run) return;
      finished = true;
      if (steps[index]!.ask || index === steps.length - 1) break;
      index++;
    }
    playing = false;
    emit();
  }

  function pause() {
    run++;
    playing = false;
    deps.stop();
    emit();
  }

  return { play, pause };
}
