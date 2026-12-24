import { describe, expect, it } from "vitest";
import { journalStats, rCoverage } from "./stats";

const t = (result: string, rResult: number | null = null, pnlCurrency: number | null = null) => ({
  result, rResult, pnlCurrency,
});

describe("journalStats", () => {
  it("leaves a trade without R out of the average instead of counting it as 0", () => {
    const s = journalStats([t("WIN", 2), t("LOSS", -1), t("WIN", null)]);
    expect(s.avgR).toBe(0.5);
    expect(s.totalR).toBe(1);
    expect(rCoverage(s)).toBe("2/3 işlemde R var");
  });

  it("does not let days without a trade, or missed setups, move any number", () => {
    const real = [t("WIN", 2, 200), t("LOSS", -1, -100)];
    expect(journalStats([...real, t("NO_TRADE"), t("MISSED", 5, 500)])).toEqual(journalStats(real));
  });

  it("says nothing rather than 0 when there is nothing to measure", () => {
    expect(journalStats([t("NO_TRADE")])).toMatchObject({ count: 0, winRate: null, avgR: null });
    expect(journalStats([t("WIN")])).toMatchObject({ count: 1, winRate: 100, avgR: null });
  });
});
