import type { ReactElement } from "react";
import { useText } from "../text/useText";
import "./Board.css";
import type { DrawAction } from "./types";

/** The areas of the board, in the units of the SVG's viewBox. */
const ZONES = {
  top: { x: 20, y: 10, width: 360, height: 50 },
  left: { x: 40, y: 70, width: 320, height: 180 },
  bottom: { x: 20, y: 260, width: 360, height: 35 },
};
// Closed list: never `eval` a formula that comes from the AI.
const FUNCTIONS: Record<string, (x: number) => number> = { "x^2": (x) => x * x };
const CURVE_SEGMENTS = 40;
const SLOPE_STEP = 1e-4;

type AxesAction = Extract<DrawAction, { type: "axes" }>;

/** Converts graph coordinates into board coordinates. */
function createScale(axes: AxesAction) {
  const zone = ZONES[axes.zone];
  const [minX, maxX] = axes.x;
  const [minY, maxY] = axes.y;
  return {
    toBoardX: (x: number) => zone.x + ((x - minX) / (maxX - minX)) * zone.width,
    toBoardY: (y: number) => zone.y + zone.height - ((y - minY) / (maxY - minY)) * zone.height,
  };
}

function renderShape(action: DrawAction, allActions: DrawAction[]): ReactElement | null {
  const findAction = (id: string) => allActions.find((other) => other.id === id);

  if (action.type === "text" || action.type === "formula") {
    const zone = ZONES[action.zone];
    return (
      <text x={zone.x + zone.width / 2} y={zone.y + zone.height / 2} textAnchor="middle" className={action.type}>
        {action.value}
      </text>
    );
  }
  if (action.type === "axes") {
    const { toBoardX, toBoardY } = createScale(action);
    const horizontal = `M${toBoardX(action.x[0])} ${toBoardY(0)}H${toBoardX(action.x[1])}`;
    const vertical = `M${toBoardX(0)} ${toBoardY(action.y[0])}V${toBoardY(action.y[1])}`;
    return <path pathLength={1} d={horizontal + vertical} />;
  }
  if (action.type === "highlight") {
    const target = findAction(action.target);
    return target ? <g className="mark">{renderShape(target, allActions)}</g> : null;
  }

  // What is left is a curve: a plot, or the tangent of a plot.
  const plot = action.type === "plot" ? action : findAction(action.of);
  if (plot?.type !== "plot") return null;
  const axes = findAction(plot.on);
  const plottedFunction = FUNCTIONS[plot.expr];
  if (axes?.type !== "axes" || !plottedFunction) return null;

  const [minX, maxX] = axes.x;
  let xValues = Array.from(
    { length: CURVE_SEGMENTS + 1 },
    (_, index) => minX + (index * (maxX - minX)) / CURVE_SEGMENTS,
  );
  let curve = plottedFunction;
  if (action.type === "tangent") {
    const slope =
      (plottedFunction(action.at + SLOPE_STEP) - plottedFunction(action.at - SLOPE_STEP)) / (2 * SLOPE_STEP);
    curve = (x) => plottedFunction(action.at) + slope * (x - action.at);
    xValues = [action.at - 1, action.at + 1];
  }

  const { toBoardX, toBoardY } = createScale(axes);
  const pathData = xValues
    .map((x, index) => `${index === 0 ? "M" : "L"}${toBoardX(x)} ${toBoardY(curve(x))}`)
    .join("");
  return <path pathLength={1} className={action.type} d={pathData} />;
}

export default function Board({ actions }: { actions: DrawAction[] }) {
  const text = useText();
  return (
    <svg className="Board" viewBox="0 0 400 300" role="img" aria-label={text.lesson.board}>
      {actions.map((action) => (
        <g key={action.id}>{renderShape(action, actions)}</g>
      ))}
    </svg>
  );
}
