/**
 * Whether a trade plan holds together: number parsing, which side of the entry
 * the stop and target belong on, and reward to risk. The journal and the daily
 * prep both use it, so the two cannot disagree about the same plan.
 */

export type Direction = "LONG" | "SHORT";

/**
 * A number typed into a form. `null` means left empty and `NaN` means typed but
 * not a number; "100abc" is the latter, where parseFloat would read 100.
 */
export function parseNumberInput(v: unknown): number | null {
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  const raw = String(v).trim();
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(raw)) return NaN;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}

export function stopSideError(direction: Direction, entry: number, stop: number): string | null {
  if (direction === "LONG" && stop >= entry) return "LONG işlemde stop, girişin altında olmalı";
  if (direction === "SHORT" && stop <= entry) return "SHORT işlemde stop, girişin üstünde olmalı";
  return null;
}

export function targetSideError(direction: Direction, entry: number, target: number): string | null {
  if (direction === "LONG" && target <= entry) return "LONG işlemde TP1, girişin üstünde olmalı";
  if (direction === "SHORT" && target >= entry) return "SHORT işlemde TP1, girişin altında olmalı";
  return null;
}

/** Without a stated direction, the stop's side of the entry implies it. */
export function impliedDirection(bias: string, entry: number, stop: number): Direction {
  if (bias === "LONG" || bias === "SHORT") return bias;
  return stop < entry ? "LONG" : "SHORT";
}

/** Reward per unit of risk, or null when the stop or target is on the wrong side. */
export function rewardToRisk(direction: Direction, entry: number, stop: number, target: number): number | null {
  if (stopSideError(direction, entry, stop) || targetSideError(direction, entry, target)) return null;
  return (target - entry) / (entry - stop);
}
