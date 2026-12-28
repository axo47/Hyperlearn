import { expect, test } from "vitest";
import { isCorrect, SAMPLE } from "./questions";

test("ignore les espaces et la casse, refuse une mauvaise réponse", () => {
  expect(isCorrect(SAMPLE[1]!, " 2 ")).toBe(true);
  expect(isCorrect(SAMPLE[0]!, "la pente de la tangente")).toBe(true);
  expect(isCorrect(SAMPLE[1]!, "3")).toBe(false);
});
