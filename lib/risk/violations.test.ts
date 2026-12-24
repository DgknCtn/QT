import { describe, expect, it } from "vitest";
import { tradesAfterStop } from "./violations";

const at = (t: string) => new Date(`2026-08-12T${t}:00Z`);
const trade = (id: string, entry: string, exit: string, netPnl: number | null) => ({
  id, entryTime: at(entry), exitTime: at(exit), netPnl,
});
const limits = { dailyLossLimitUsd: 100, maxConsecutiveLosses: 0 };

describe("tradesAfterStop", () => {
  it("finds trades opened after the daily limit was hit, not those already open", () => {
    const trades = [
      trade("a", "14:00", "14:30", -100),
      trade("open", "14:10", "15:30", 50),
      trade("late", "15:00", "15:10", -20),
    ];
    expect(tradesAfterStop(trades, limits).map((t) => t.id)).toEqual(["late"]);
  });

  it("keeps the day stopped even after a later win", () => {
    const trades = [trade("a", "14:00", "14:30", -100), trade("b", "15:00", "15:10", 500), trade("c", "16:00", "16:10", 5)];
    expect(tradesAfterStop(trades, limits).map((t) => t.id)).toEqual(["b", "c"]);
  });

  it("counts a losing streak, starts each day afresh, and finds nothing without limits", () => {
    const next = { id: "n", entryTime: new Date("2026-08-13T14:00:00Z"), exitTime: new Date("2026-08-13T14:10:00Z"), netPnl: -1 };
    const trades = [trade("a", "14:00", "14:10", -1), trade("b", "14:20", "14:30", -1), trade("c", "14:40", "14:50", 1), next];
    expect(tradesAfterStop(trades, { dailyLossLimitUsd: 0, maxConsecutiveLosses: 2 }).map((t) => t.id)).toEqual(["c"]);
    expect(tradesAfterStop(trades, { dailyLossLimitUsd: 0, maxConsecutiveLosses: 0 })).toEqual([]);
  });
});
