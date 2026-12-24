import type { BrokerSource } from "./sources";
import { contractRoot } from "./symbols";

/**
 * Finds stored positions that a new import describes differently.
 *
 * A position's key comes from its first and last fill, so when the rules for
 * splitting fills change, importing the same file gives new keys and the same
 * fills would be counted twice. One account holds one position per symbol and
 * direction at a time, so two that overlap in time are about the same fills.
 */

type Position = {
  externalRef: string;
  account: string | null;
  instrument: string;
  direction: string;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
};
export type StoredPosition = Position & { id: string; entryTime: Date; exitTime: Date };
export type IncomingPosition = Position & { entryTime: string; exitTime: string };

export type Superseded = {
  /** Old positions the import fully covers, each with the new one that inherits its notes. */
  replacements: { oldId: string; newRef: string }[];
  /** New rows built from only part of a stored position: the file starts or ends inside it. */
  partial: string[];
};

const QUARTER_HOUR = 15 * 60_000;
const MAX_ZONE_SHIFT = 26 * 60 * 60_000;

export function findSuperseded(
  stored: readonly StoredPosition[],
  incoming: readonly IncomingPosition[],
  source: BrokerSource
): Superseded {
  const symbol = (p: Position) => (source === "TRADOVATE" ? contractRoot(p.instrument) : p.instrument);
  const incomingRefs = new Set(incoming.map((r) => r.externalRef));
  const storedRefs = new Set(stored.map((s) => s.externalRef));

  const byKey = new Map<string, StoredPosition[]>();
  const keyOf = (p: Position) => `${p.account ?? ""}|${symbol(p)}`;
  for (const s of stored) {
    if (incomingRefs.has(s.externalRef)) continue;
    byKey.set(keyOf(s), [...(byKey.get(keyOf(s)) ?? []), s]);
  }

  type New = { ref: string; from: number; to: number };
  const hits = new Map<StoredPosition, { rows: New[]; shifted: boolean }>();
  for (const r of incoming) {
    if (storedRefs.has(r.externalRef)) continue;
    const row = { ref: r.externalRef, from: Date.parse(r.entryTime), to: Date.parse(r.exitTime) };
    for (const s of byKey.get(keyOf(r)) ?? []) {
      const from = s.entryTime.getTime();
      const to = s.exitTime.getTime();
      const same =
        r.direction === s.direction && r.quantity === s.quantity &&
        r.entryPrice === s.entryPrice && r.exitPrice === s.exitPrice;
      const shift = row.from - from;
      const shifted =
        source === "TRADOVATE" && same && shift !== 0 && shift === row.to - to &&
        shift % QUARTER_HOUR === 0 && Math.abs(shift) <= MAX_ZONE_SHIFT;
      // OKX can hold a long and a short in one symbol, so there the direction must match too.
      const comparable = source !== "OKX" || r.direction === s.direction;
      const overlaps = comparable && ((row.from < to && from < row.to) || (row.from === from && row.to === to));
      if (!shifted && !overlaps) continue;
      const hit = hits.get(s) ?? { rows: [], shifted: false };
      hit.rows.push(row);
      hit.shifted ||= shifted;
      hits.set(s, hit);
    }
  }

  const covered = ([s, { rows, shifted }]: [StoredPosition, { rows: New[]; shifted: boolean }]) =>
    shifted ||
    (rows.some((r) => r.from <= s.entryTime.getTime()) && rows.some((r) => r.to >= s.exitTime.getTime()));

  const partial = new Set<string>();
  for (const hit of hits) if (!covered(hit)) for (const r of hit[1].rows) partial.add(r.ref);

  const replacements: Superseded["replacements"] = [];
  for (const hit of hits) {
    const [s, { rows }] = hit;
    if (!covered(hit)) continue;
    if (rows.some((r) => partial.has(r.ref))) {
      for (const r of rows) partial.add(r.ref);
      continue;
    }
    replacements.push({ oldId: s.id, newRef: [...rows].sort((a, b) => a.from - b.from)[0].ref });
  }
  return { replacements, partial: [...partial] };
}
