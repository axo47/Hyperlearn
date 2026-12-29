import { expect, test } from "vitest";
import { en } from "../../text/en";
import { isCorrect, sampleQuestions } from "./questions";

test("ignores spaces and case, and refuses a wrong answer", () => {
  const samples = sampleQuestions(en);
  expect(isCorrect(samples[1]!, " 2 ")).toBe(true);
  expect(isCorrect(samples[0]!, "the slope of the tangent")).toBe(true);
  expect(isCorrect(samples[1]!, "3")).toBe(false);
});
