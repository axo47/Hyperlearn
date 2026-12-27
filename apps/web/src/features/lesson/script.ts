// Script écrit à la main, tiré de l’exemple du plan.
import type { Step } from "../../whiteboard/types";

export const script: Step[] = [
  { say: "Partons d’une courbe, f de x égale x au carré.", draw: [
    { type: "formula", id: "eq", zone: "top", value: "f(x) = x²" },
    { type: "axes", id: "ax", zone: "left", x: [-1, 3], y: [-1, 9] },
    { type: "plot", id: "f", on: "ax", expr: "x^2" } ] },
  { say: "En x égale 1, cette droite touche tout juste la courbe. Sa pente est la dérivée.", draw: [
    { type: "tangent", id: "t", of: "f", at: 1 },
    { type: "highlight", id: "h", target: "t" } ] },
  { say: "Avant de continuer : selon toi, quelle est la pente en x égale 0 ?",
    ask: { expected: "0", hint: "Regarde comme la courbe est plate à cet endroit." },
    draw: [{ type: "text", id: "q", zone: "bottom", value: "Pente en x = 0 ?" }] },
  { say: "La pente y est nulle : la tangente est horizontale.", draw: [
    { type: "tangent", id: "t0", of: "f", at: 0 } ] },
];
