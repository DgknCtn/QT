import { describe, expect, it } from "vitest";
import { parseBrokerFile } from "@/app/(app)/trade-log/parse-file";
import { findSuperseded, type StoredPosition } from "./supersede";
import { contractRoot } from "./symbols";

type B = [time: string, side: "BUY" | "SELL", qty: number, price: number, pnl: number, fee: number, id: string];
const binance = (fills: B[]) =>
  parseBrokerFile(
    ["Uid,Time,Symbol,Side,Price,Quantity,Fee,Realized Profit,Trade ID",
      ...fills.map(([t, side, qty, price, pnl, fee, id]) => `1,2026-08-10 ${t},BTCUSDT,${side},${price},${qty},${fee}USDT,${pnl},${id}`),
    ].join("\n"), "BINANCE_FUTURES", 0);
const sum = (xs: (number | null)[]) => xs.reduce<number>((s, x) => s + (x ?? 0), 0);

describe("a fill that crosses zero", () => {
  const { rows, warnings } = binance([
    ["10:00:00", "BUY", 1, 100, 0, 0.1, "1"],
    ["11:00:00", "SELL", 3, 110, 10, 0.3, "2"],
    ["12:00:00", "BUY", 2, 105, 10, 0.2, "3"],
  ]);
  const [short, long] = rows;

  it("closes one position and opens the opposite one", () => {
    expect(rows.map((r) => [r.direction, r.quantity, r.entryPrice, r.exitPrice])).toEqual([
      ["SHORT", 2, 110, 105],
      ["LONG", 1, 100, 110],
    ]);
    expect(warnings).toEqual([]);
  });

  it("gives the profit to the closing part, shares the fee by size, loses nothing", () => {
    expect([long.grossPnl, short.grossPnl]).toEqual([10, 10]);
    expect(long.fees).toBeCloseTo(0.2, 10);
    expect(sum(rows.map((r) => r.fees))).toBeCloseTo(0.6, 10);
    expect(sum(rows.map((r) => r.netPnl))).toBeCloseTo(19.4, 10);
    expect(long.externalRef).not.toBe(short.externalRef);
  });

  it("does the same for Tradovate, whose profit comes from the prices", () => {
    const { rows } = parseBrokerFile(
      ["Account,Contract,B/S,avgPrice,filledQty,Fill Time,Commission",
        "A,MNQZ6,Buy,100,1,2026-08-10T14:00:00Z,1", "A,MNQZ6,Sell,110,3,2026-08-10T14:05:00Z,3",
        "A,MNQZ6,Buy,105,2,2026-08-10T14:09:00Z,2"].join("\n"), "TRADOVATE");
    expect(rows.map((r) => [r.direction, r.quantity, r.grossPnl, r.commission])).toEqual([
      ["SHORT", 2, 20, 4], ["LONG", 1, 20, 2],
    ]);
  });
});

describe("fills in the same second", () => {
  it("are put in the exchange's order, giving one position", () => {
    // File order would close (id 10) before the last entry (id 9).
    const { rows } = binance([
      ["10:00:00", "BUY", 1, 100, 0, 0, "8"],
      ["10:00:00", "SELL", 2, 110, 20, 0, "10"],
      ["10:00:00", "BUY", 1, 100, 0, 0, "9"],
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ direction: "LONG", quantity: 2, grossPnl: 20 });
  });

  it("without ids follow the file, also when it is newest first", () => {
    const csv = (lines: string[]) => ["Contract,B/S,avgPrice,filledQty,Fill Time", ...lines].join("\n");
    const lines = ["MNQZ6,Buy,100,1,2026-08-10T14:00:00Z", "MNQZ6,Sell,110,1,2026-08-10T14:00:00Z",
      "MNQZ6,Buy,100,1,2026-08-10T15:00:00Z", "MNQZ6,Sell,110,1,2026-08-10T15:00:00Z"];
    for (const file of [lines, [...lines].reverse()])
      expect(parseBrokerFile(csv(file), "TRADOVATE").rows.map((r) => r.direction)).toEqual(["LONG", "LONG"]);
  });
});

describe("hedge mode", () => {
  it("Binance: makes no positions when fills cannot belong to one net position", () => {
    // Long and short held together: the second BUY closes the short at a profit.
    const { rows, warnings } = binance([
      ["10:00:00", "BUY", 2, 100, 0, 0, "1"], ["10:10:00", "SELL", 1, 110, 0, 0, "2"],
      ["10:20:00", "BUY", 1, 105, 5, 0, "3"], ["10:30:00", "SELL", 2, 120, 40, 0, "4"],
    ]);
    expect(rows).toEqual([]);
    expect(warnings.join(" ")).toMatch(/BTCUSDT.*hedge/i);
  });

  it("OKX: keeps long and short apart, because its file names them", () => {
    const line = (id: number, t: string, action: string, price: number, pnl: number) =>
      `${id},2026-08-10 ${t},BTC-USDT-SWAP,${action},1,${price},0,${pnl}`;
    const { rows } = parseBrokerFile(
      ["UID:1,Account Type:Main,Time Zone:UTC+0", "id,Time,Symbol,Action,Amount,Filled Price,Fee,PnL",
        line(1, "10:00:00", "Open long", 100, 0), line(2, "10:10:00", "Open short", 110, 0),
        line(3, "10:20:00", "Close short", 105, 5), line(4, "10:30:00", "Close long", 120, 20)].join("\n"), "OKX");
    expect(rows.map((r) => [r.direction, r.grossPnl])).toEqual([["SHORT", 5], ["LONG", 20]]);
  });
});

it.each([["M2KZ6", "M2K"], ["MNQZ6", "MNQ"], ["NQH27", "NQ"], ["ESU6", "ES"], ["6EZ6", "6E"], ["M2K", "M2K"]])(
  "contractRoot(%s) is %s", (contract, root) => expect(contractRoot(contract)).toBe(root));

it("reads Tradovate's times in the chosen zone, daylight saving included, and fills the quarter", () => {
  const csv = (day: string) => ["Contract,B/S,avgPrice,filledQty,Fill Time",
    `M2KZ6,Buy,100,1,${day} 10:00:05`, `M2KZ6,Sell,101,1,${day} 10:05:00`].join("\n");
  const at = (day: string, zone: string) => parseBrokerFile(csv(day), "TRADOVATE", zone).rows[0];
  expect(at("08/10/2026", "America/New_York")).toMatchObject({
    entryTime: "2026-08-10T14:00:05.000Z", session: "NY_AM", quarter90: "Q3", grossPnl: 5 });
  expect(at("12/10/2026", "America/New_York").entryTime).toBe("2026-12-10T15:00:05.000Z");
  expect(at("08/10/2026", "Europe/Istanbul")).toMatchObject({ entryTime: "2026-08-10T07:00:05.000Z", session: "LONDON" });
});

describe("findSuperseded: importing again after the rules changed", () => {
  const old = (o: Partial<StoredPosition> = {}): StoredPosition => ({
    id: "old", externalRef: "a:3", account: "1", instrument: "BTCUSDT", direction: "LONG", quantity: 1,
    entryPrice: 100, exitPrice: 110, entryTime: new Date("2026-08-10T10:00:00Z"), exitTime: new Date("2026-08-10T12:00:00Z"), ...o });
  const row = (ref: string, from: string, to: string, o = {}) => ({
    externalRef: ref, account: "1", instrument: "BTCUSDT", direction: "LONG" as const, quantity: 1, entryPrice: 100, exitPrice: 110,
    entryTime: `2026-08-10T${from}:00Z`, exitTime: `2026-08-10T${to}:00Z`, ...o });

  it("finds the old merged position behind the two it is now split into", () => {
    const r = findSuperseded([old()], [row("a:2", "10:00", "11:00"), row("2:3", "11:00", "12:00")], "BINANCE_FUTURES");
    expect(r.replacements).toEqual([{ oldId: "old", newRef: "a:2" }]);
    expect(r.partial).toEqual([]);
  });

  it("leaves the old one alone when the new file starts in the middle of it", () => {
    const r = findSuperseded([old()], [row("9:3", "11:00", "12:00")], "BINANCE_FUTURES");
    expect(r).toEqual({ replacements: [], partial: ["9:3"] });
  });

  it("ignores other accounts, symbols, the same key and positions that only touch", () => {
    const rows = [row("x", "10:00", "11:00", { account: "2" }), row("y", "10:00", "11:00", { instrument: "ETHUSDT" }),
      row("a:3", "10:00", "12:00"), row("z", "12:00", "13:00")];
    expect(findSuperseded([old()], rows, "BINANCE_FUTURES")).toEqual({ replacements: [], partial: [] });
  });

  it("Tradovate: recognises a position under its old name or read in another time zone", () => {
    const m2k = old({ instrument: "M2KZ6" });
    expect(findSuperseded([m2k], [row("n", "10:00", "12:00", { instrument: "M2K" })], "TRADOVATE").replacements).toHaveLength(1);
    expect(findSuperseded([m2k], [row("n", "07:00", "09:00", { instrument: "M2K" })], "TRADOVATE").replacements).toHaveLength(1);
    expect(findSuperseded([m2k], [row("n", "07:07", "09:07", { instrument: "M2K" })], "TRADOVATE").replacements).toHaveLength(0);
  });
});
