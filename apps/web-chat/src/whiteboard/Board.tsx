import type { ReactElement } from "react";
import type { DrawAction } from "./types";

const ZONES = { top: { x: 20, y: 10, w: 360, h: 50 }, left: { x: 40, y: 70, w: 320, h: 180 },
  bottom: { x: 20, y: 260, w: 360, h: 35 } };
// Liste fermée : jamais d’eval sur une formule venant de l’IA.
const FUNCTIONS: Record<string, (x: number) => number> = { "x^2": (x) => x * x };
type Axes = Extract<DrawAction, { type: "axes" }>;

function scale(a: Axes) {
  const z = ZONES[a.zone];
  return {
    x: (v: number) => z.x + ((v - a.x[0]) / (a.x[1] - a.x[0])) * z.w,
    y: (v: number) => z.y + z.h - ((v - a.y[0]) / (a.y[1] - a.y[0])) * z.h,
  };
}

function shape(a: DrawAction, all: DrawAction[]): ReactElement | null {
  const find = (id: string) => all.find((o) => o.id === id);
  if (a.type === "text" || a.type === "formula") {
    const z = ZONES[a.zone];
    return <text x={z.x + z.w / 2} y={z.y + z.h / 2} textAnchor="middle"
      className={a.type}>{a.value}</text>;
  }
  if (a.type === "axes") {
    const s = scale(a);
    return <path pathLength={1} d={`M${s.x(a.x[0])} ${s.y(0)}H${s.x(a.x[1])}M${s.x(0)} ${s.y(a.y[0])}V${s.y(a.y[1])}`} />;
  }
  if (a.type === "highlight") {
    const target = find(a.target);
    return target ? <g className="mark">{shape(target, all)}</g> : null;
  }
  const plot = a.type === "plot" ? a : find(a.of);
  if (plot?.type !== "plot") return null;
  const axes = find(plot.on);
  const f = FUNCTIONS[plot.expr];
  if (axes?.type !== "axes" || !f) return null;
  const s = scale(axes);
  let xs = Array.from({ length: 41 }, (_, i) => axes.x[0] + (i * (axes.x[1] - axes.x[0])) / 40);
  let g = f;
  if (a.type === "tangent") {
    const slope = (f(a.at + 1e-4) - f(a.at - 1e-4)) / 2e-4;
    g = (x) => f(a.at) + slope * (x - a.at);
    xs = [a.at - 1, a.at + 1];
  }
  return <path pathLength={1} className={a.type}
    d={xs.map((x, i) => `${i ? "L" : "M"}${s.x(x)} ${s.y(g(x))}`).join("")} />;
}

export default function Board({ actions }: { actions: DrawAction[] }) {
  return (
    <svg className="board" viewBox="0 0 400 300" role="img" aria-label="Tableau blanc">
      {actions.map((a) => <g key={a.id}>{shape(a, actions)}</g>)}
    </svg>
  );
}
