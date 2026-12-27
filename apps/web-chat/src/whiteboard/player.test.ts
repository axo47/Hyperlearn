import { expect, test } from "vitest";
import { createPlayer, PlayerState } from "./player";

const tick = () => new Promise((r) => setTimeout(r));

test("attend la voix et le dessin, puis s’arrête à la question", async () => {
  const voices: (() => void)[] = [];
  let state: PlayerState = { index: -1, playing: false };
  const player = createPlayer(
    [{ say: "a" }, { say: "b", ask: { expected: "0", hint: "" } }, { say: "c" }],
    { say: () => new Promise<void>((r) => voices.push(r)), draw: async () => {}, stop: () => {} },
    (s) => (state = s),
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

test("pause bloque l’avancement", async () => {
  let done = () => {};
  let state: PlayerState = { index: -1, playing: false };
  const player = createPlayer(
    [{ say: "a" }, { say: "b" }],
    { say: () => new Promise<void>((r) => (done = r)), draw: async () => {}, stop: () => {} },
    (s) => (state = s),
  );
  player.play();
  player.pause();
  done();
  await tick();
  expect(state).toEqual({ index: 0, playing: false });
});
