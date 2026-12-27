export type Zone = "top" | "left" | "bottom";
export type DrawAction =
  | { type: "text"; id: string; zone: Zone; value: string }
  | { type: "formula"; id: string; zone: Zone; value: string }
  | { type: "axes"; id: string; zone: Zone; x: [number, number]; y: [number, number] }
  | { type: "plot"; id: string; on: string; expr: string }
  | { type: "tangent"; id: string; of: string; at: number }
  | { type: "highlight"; id: string; target: string };
export type Step = { say: string; draw?: DrawAction[]; ask?: { expected: string; hint: string } };
