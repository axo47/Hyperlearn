import { expect, test } from "vitest";
import { createPlayer, PlayerState } from "./player";

const tick = () => new Promise((resolve) => setTimeout(resolve));

test("waits for the voice and the drawing, then stops at the question", async () => {
  const voices: (() => void)[] = [];
  let state: PlayerState = { index: -1, playing: false };
  const player = createPlayer(
    [{ say: "a" }, { say: "b", ask: { expected: "0", hint: "" } }, { say: "c" }],
    { say: () => new Promise<void>((resolve) => voices.push(resolve)), draw: async () => {}, stop: () => {} },
    (newState) => (state = newState),
  );
  player.play();
  await tick();
  expect(state.index).toBe(0);
  voices[0]!();
  await tick();
  expect(state.index).toBe(1);
  voices[1]!();
  await tick();
  expect(state).toEqual({ index: 1, playing: false });
});

test("pausing stops the lesson from advancing", async () => {
  let finishVoice = () => {};
  let state: PlayerState = { index: -1, playing: false };
  const player = createPlayer(
    [{ say: "a" }, { say: "b" }],
    { say: () => new Promise<void>((resolve) => (finishVoice = resolve)), draw: async () => {}, stop: () => {} },
    (newState) => (state = newState),
  );
  player.play();
  player.pause();
  finishVoice();
  await tick();
  expect(state).toEqual({ index: 0, playing: false });
});
