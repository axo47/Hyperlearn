// Written by hand, from the example in the plan.
import type { Text } from "../../text/en";
import type { Step } from "../../whiteboard/types";

export function createScript({ lesson: { script } }: Text): Step[] {
  return [
    { say: script.curve, draw: [
      { type: "formula", id: "eq", zone: "top", value: "f(x) = x²" },
      { type: "axes", id: "ax", zone: "left", x: [-1, 3], y: [-1, 9] },
      { type: "plot", id: "f", on: "ax", expr: "x^2" } ] },
    { say: script.tangent, draw: [
      { type: "tangent", id: "t", of: "f", at: 1 },
      { type: "highlight", id: "h", target: "t" } ] },
    { say: script.question,
      ask: { expected: "0", hint: script.questionHint },
      draw: [{ type: "text", id: "q", zone: "bottom", value: script.questionLabel }] },
    { say: script.answer, draw: [{ type: "tangent", id: "t0", of: "f", at: 0 }] },
  ];
}
