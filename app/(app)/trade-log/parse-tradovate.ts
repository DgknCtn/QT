import { quarterFields } from "@/lib/broker/quarter-fields";
import { contractRoot } from "@/lib/broker/symbols";
import { TZDate } from "@date-fns/tz";
import { coverage } from "@/lib/broker/coverage";
import Papa from "papaparse";
import { shareByQty, summarizeCycle, walkFlatToFlat } from "@/lib/broker/cycle-engine";
import type { ParsedTradeRow, ParseResult } from "@/lib/broker/parsed-row";

export type { ParsedTradeRow, ParseResult } from "@/lib/broker/parsed-row";

// $ value per 1.00 point move, per contract. Extend as needed.
const CONTRACT_MULTIPLIERS: Record<string, number> = {
  MNQ: 2, NQ: 20,
  MES: 5, ES: 50,
  MYM: 0.5, YM: 5,
  M2K: 5, RTY: 50,
  MGC: 10, GC: 100,
  MCL: 100, CL: 1000,
  SIL: 1000,
};

const ACCOUNT_KEYS = ["Account"];
const CONTRACT_KEYS = ["Contract", "Symbol"];
const SIDE_KEYS = ["B/S", "Side", "Action"];
const PRICE_KEYS = ["avgPrice", "Avg Fill Price", "Fill Price", "Price"];
const QTY_KEYS = ["filledQty", "Filled Qty", "Qty", "Quantity"];
const TIME_KEYS = ["Fill Time", "Timestamp", "Date/Time", "Date"];
const COMMISSION_KEYS = ["Commission", "Comm"];
const FEES_KEYS = ["Fees", "Fee"];

function findHeader(headers: string[], candidates: string[]): string | null {
  const lower = headers.map((h) => h.trim().toLowerCase());
  for (const c of candidates) {
    const idx = lower.indexOf(c.toLowerCase());
    if (idx !== -1) return headers[idx];
  }
  return null;
}

type Fill = {
  account: string | null;
  root: string;
  side: "Buy" | "Sell";
  qty: number;
  price: number;
  time: Date;
  commission: number;
  fees: number;
};

/**
 * Tradovate writes wall time without a zone, so the user names it. A time that
 * carries its own offset is taken as it is.
 */
export function parseTradovateTime(raw: string, zone: string): Date | null {
  const s = raw.trim();
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(s) && /\d[T ]\d/.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const m = /^(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\/(\d{1,2})\/(\d{4}))(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*([AP]M)?)?$/i.exec(s);
  if (!m) return null;
  const [year, month, day] = m[1] ? [m[1], m[2], m[3]] : [m[6], m[4], m[5]];
  let hour = Number(m[7] ?? 0);
  if (m[10]) hour = (hour % 12) + (m[10].toUpperCase() === "PM" ? 12 : 0);
  const time = new TZDate(+year, +month - 1, +day, hour, Number(m[8] ?? 0), Number(m[9] ?? 0), zone).getTime();
  return Number.isNaN(time) ? null : new Date(time);
}

function splitFill(f: Fill, closingQty: number) {
  const commission = shareByQty(f.commission, f.qty, closingQty);
  const fees = shareByQty(f.fees, f.qty, closingQty);
  return {
    closing: { ...f, qty: closingQty, commission: commission.closing, fees: fees.closing },
    opening: { ...f, qty: f.qty - closingQty, commission: commission.opening, fees: fees.opening },
  };
}

export function parseTradovateCsv(csvText: string, zone = "UTC"): ParseResult {
  const warnings: string[] = [];
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const headers = parsed.meta.fields ?? [];
  const accountKey = findHeader(headers, ACCOUNT_KEYS);
  const contractKey = findHeader(headers, CONTRACT_KEYS);
  const sideKey = findHeader(headers, SIDE_KEYS);
  const priceKey = findHeader(headers, PRICE_KEYS);
  const qtyKey = findHeader(headers, QTY_KEYS);
  const timeKey = findHeader(headers, TIME_KEYS);
  const commissionKey = findHeader(headers, COMMISSION_KEYS);
  const feesKey = findHeader(headers, FEES_KEYS);

  if (!contractKey || !sideKey || !priceKey || !qtyKey || !timeKey) {
    warnings.push(
      "CSV kolonları tanınamadı. Tradovate 'Fills' raporu export ettiğinizden emin olun (Account Reports → Fills → Export CSV)."
    );
    return { rows: [], warnings };
  }

  const fills: Fill[] = [];
  let badRows = 0;
  for (const row of parsed.data) {
    const contractRaw = row[contractKey];
    const sideRaw = row[sideKey];
    const priceRaw = row[priceKey];
    const qtyRaw = row[qtyKey];
    const timeRaw = row[timeKey];
    if (!contractRaw || !sideRaw || !priceRaw || !qtyRaw || !timeRaw) {
      badRows++;
      continue;
    }

    const qty = Math.abs(parseFloat(qtyRaw));
    const price = parseFloat(priceRaw);
    const time = parseTradovateTime(timeRaw, zone);
    if (!qty || Number.isNaN(price) || !time) {
      badRows++;
      continue;
    }

    const side: "Buy" | "Sell" = sideRaw.trim().toUpperCase().startsWith("B") ? "Buy" : "Sell";

    fills.push({
      account: accountKey ? (row[accountKey] || null) : null,
      root: contractRoot(contractRaw),
      side,
      qty,
      price,
      time,
      commission: commissionKey ? parseFloat(row[commissionKey] || "0") || 0 : 0,
      fees: feesKey ? parseFloat(row[feesKey] || "0") || 0 : 0,
    });
  }

  if (fills.length === 0) {
    warnings.push("Dosyada geçerli fill satırı bulunamadı.");
    return { rows: [], warnings };
  }
  if (badRows > 0) warnings.push(`${badRows} satır okunamadı ve atlandı.`);

  // Group fills by account + contract root, sort chronologically, then
  // walk flat -> flat cycles: a trade starts when position leaves 0 and
  // ends the moment it returns to 0.
  const groups = new Map<string, Fill[]>();
  for (const f of fills) {
    const gKey = `${f.account ?? ""}|${f.root}`;
    if (!groups.has(gKey)) groups.set(gKey, []);
    groups.get(gKey)!.push(f);
  }

  const rows: ParsedTradeRow[] = [];

  for (const groupFills of groups.values()) {
    const { cycles, leftover } = walkFlatToFlat(groupFills, splitFill);

    for (const cycle of cycles) {
      rows.push(buildTradeRow(cycle, warnings));
    }

    if (leftover.length > 0) {
      warnings.push(
        `${groupFills[0].root} için pozisyon dönem sonunda flat'a dönmedi — açık kalan fill'ler içe aktarılmadı.`
      );
    }
  }

  rows.sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime());
  return { rows, warnings, meta: coverage(fills) };
}

function buildTradeRow(cycle: Fill[], warnings: string[]): ParsedTradeRow {
  const first = cycle[0];
  const { direction, quantity, entryPrice, exitPrice, entryTime, exitTime, durationSec } =
    summarizeCycle(cycle);

  const commission = cycle.reduce((s, f) => s + f.commission, 0);
  const fees = cycle.reduce((s, f) => s + f.fees, 0);

  const multiplier = CONTRACT_MULTIPLIERS[first.root];
  const needsManualPnl = multiplier == null;
  const grossPnl = needsManualPnl
    ? null
    : (exitPrice - entryPrice) * multiplier * quantity * (direction === "LONG" ? 1 : -1);
  const netPnl = grossPnl == null ? null : grossPnl - commission - fees;

  if (needsManualPnl) {
    warnings.push(`${first.root} için point-value tanımlı değil — P&L manuel girilmeli.`);
  }

  const externalRef = `${first.account ?? ""}|${first.root}|${entryTime.toISOString()}|${exitTime.toISOString()}|${quantity}`;

  return {
    key: externalRef,
    source: "TRADOVATE",
    account: first.account,
    instrument: first.root,
    direction,
    quantity,
    entryPrice,
    exitPrice,
    entryTime: entryTime.toISOString(),
    exitTime: exitTime.toISOString(),
    durationSec,
    grossPnl,
    commission: commission || null,
    fees: fees || null,
    netPnl,
    externalRef,
    needsManualPnl,
    fundingFee: null, // vadeli kontratta funding yok
    baseAsset: first.root,
    ...quarterFields(entryTime),
  };
}
