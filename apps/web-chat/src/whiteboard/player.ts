// No React here. A step ends once both the voice AND the drawing are done.
import type { Step } from "./types";

export type PlayerState = { index: number; playing: boolean };
type PlayerDependencies = {
  say: (step: Step) => Promise<void>;
  draw: (step: Step) => Promise<void>;
  stop: () => void;
};

export function createPlayer(
  steps: Step[],
  dependencies: PlayerDependencies,
  onChange: (state: PlayerState) => void,
) {
  let index = -1;
  let playing = false;
  let stepFinished = true;
  /** Goes up on each play or pause, so that an older playback knows it must stop. */
  let latestRun = 0;
  const notify = () => onChange({ index, playing });

  async function play() {
    if (playing) return;
    const currentRun = ++latestRun;
    playing = true;
    if (stepFinished) index = index >= steps.length - 1 ? 0 : index + 1;
    while (currentRun === latestRun) {
      stepFinished = false;
      notify();
      await Promise.all([dependencies.say(steps[index]!), dependencies.draw(steps[index]!)]);
      if (currentRun !== latestRun) return;
      stepFinished = true;
      if (steps[index]!.ask || index === steps.length - 1) break;
      index++;
    }
    playing = false;
    notify();
  }

  function pause() {
    latestRun++;
    playing = false;
    dependencies.stop();
    notify();
  }

  return { play, pause };
}
