import { describe, expect, it } from "vitest";
import { buildDraft, findPlan, groupForReview, type ReviewPosition } from "./review-queue";

const pos = (id: string, o: Partial<ReviewPosition> = {}): ReviewPosition => ({
  id, source: "BINANCE_FUTURES", instrument: "BTCUSDT", baseAsset: "BTC", direction: "LONG", quantity: 1,
  entryPrice: 100, exitPrice: 110, session: "NY_AM", quarter90: "Q3", netPnl: 10, riskUsd: null,
  entryTime: new Date("2026-08-12T14:00:00Z"), exitTime: new Date("2026-08-12T14:30:00Z"), ...o,
});
const ids = (ps: ReviewPosition[]) => groupForReview(ps).map((g) => g.positions.map((p) => p.id));

describe("groupForReview", () => {
  it("puts one coin, session and direction on one card, across exchanges", () => {
    expect(ids([pos("a"), pos("b", { source: "OKX", instrument: "BTC-USDT-SWAP" })])).toEqual([["a", "b"]]);
  });

  it("keeps other coins, sessions, directions and days apart, newest first", () => {
    const later = (m: number) => new Date(`2026-08-12T15:0${m}:00Z`);
    expect(ids([
      pos("a"), pos("coin", { baseAsset: "ETH", entryTime: later(1) }), pos("session", { session: "NY_PM", entryTime: later(2) }),
      pos("short", { direction: "SHORT", entryTime: later(3) }), pos("day", { entryTime: new Date("2026-08-13T14:00:00Z") }),
    ])).toEqual([["day"], ["short"], ["session"], ["coin"], ["a"]]);
  });

  it("gives every futures position its own card", () => {
    const nq = { source: "TRADOVATE", instrument: "NQ", baseAsset: "NQ" };
    expect(ids([pos("a", nq), pos("b", nq)])).toHaveLength(2);
  });
});

describe("buildDraft", () => {
  it("adds up the money and weights the prices by size", () => {
    const d = buildDraft([pos("a", { quantity: 3, netPnl: 30 }), pos("b", { entryPrice: 104, netPnl: -40 })]);
    expect(d).toMatchObject({ pnlCurrency: -10, result: "LOSS", entryPrice: 101, marketGroup: "CRYPTO", direction: "LONG", session: "NY_AM" });
    expect(d.date).toEqual(new Date("2026-08-12T00:00:00Z"));
  });

  it("gives an R only when every position has its risk", () => {
    expect(buildDraft([pos("a", { riskUsd: 5 }), pos("b")]).rResult).toBeNull();
    expect(buildDraft([pos("a", { riskUsd: 5 }), pos("b", { riskUsd: 5 })]).rResult).toBe(2);
  });

  it("dates an evening trade by its ET day", () => {
    expect(buildDraft([pos("a", { entryTime: new Date("2026-08-13T01:00:00Z") })]).date).toEqual(new Date("2026-08-12T00:00:00Z"));
  });
});

describe("findPlan", () => {
  const prep = (id: string, createdAt: string, goNoGoStatus: string | null) =>
    ({ id, date: new Date("2026-08-12T00:00:00Z"), createdAt: new Date(createdAt), goNoGoStatus });

  it("takes the last prep written before the entry, never one written after", () => {
    const preps = [prep("early", "2026-08-12T12:00:00Z", "WAIT"), prep("last", "2026-08-12T13:00:00Z", "GO"), prep("after", "2026-08-12T15:00:00Z", "GO")];
    expect(findPlan([pos("a")], preps)).toEqual({ prepId: "last", goStatusAtEntry: "GO" });
    expect(findPlan([pos("a")], [preps[2]])).toEqual({ prepId: null, goStatusAtEntry: "NO_CHECKLIST" });
  });

  it("records entering against the plan", () => {
    expect(findPlan([pos("a")], [prep("p", "2026-08-12T12:00:00Z", "NO_GO")]).goStatusAtEntry).toBe("NO_GO_BUT_ENTERED");
    expect(findPlan([pos("a")], [prep("p", "2026-08-12T12:00:00Z", null)]).goStatusAtEntry).toBe("WAIT_BUT_ENTERED");
  });
});
