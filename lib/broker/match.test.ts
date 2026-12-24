import { describe, it, expect } from "vitest";
import { rankMatchCandidates, normalizeInstrument } from "./match";

const broker = {
  instrument: "PUMP-USDT-SWAP",
  direction: "LONG",
  entryTime: new Date("2026-08-20T10:00:00Z"),
};

const candidate = (o: Partial<Parameters<typeof rankMatchCandidates>[1][number]>) => ({
  id: "t1",
  date: new Date("2026-08-20T00:00:00Z"),
  instrument: "PUMPUSDT",
  direction: "LONG",
  setupType: "SSMT",
  result: "WIN",
  ...o,
});

describe("normalizeInstrument", () => {
  it("iki borsanın aynı coin'i için aynı kimliği verir", () => {
    // Kural lib/broker/symbols.ts'te; burada yalnızca eşleştirmenin ona
    // dayandığını sabitliyoruz.
    expect(normalizeInstrument("PUMP-USDT-SWAP")).toBe(normalizeInstrument("PUMPUSDT"));
  });
});

describe("rankMatchCandidates", () => {
  it("gün + yön + enstrüman tutan aday en üstte", () => {
    const ranked = rankMatchCandidates(broker, [
      candidate({ id: "zayif", direction: "SHORT", instrument: "BTCUSDT", date: new Date("2026-08-10") }),
      candidate({ id: "tam" }),
    ]);
    expect(ranked[0].id).toBe("tam");
    expect(ranked[0].score).toBe(3);
    expect(ranked[0].reasons).toEqual(["aynı gün", "aynı yön", "aynı enstrüman"]);
  });

  it("zayıf adayları elemiyor, sıralıyor", () => {
    // Kullanici enstrumani journal'a farkli yazmis olabilir; karar onun.
    const ranked = rankMatchCandidates(broker, [
      candidate({ id: "a", instrument: "BAŞKA" }),
      candidate({ id: "b" }),
    ]);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].id).toBe("b");
  });

  it("hiç aday yoksa boş döner", () => {
    expect(rankMatchCandidates(broker, [])).toEqual([]);
  });
});

it("compares the broker's ET day with the journal's calendar day", () => {
  // 21:00 ET on the 19th is already the 20th in UTC and Istanbul.
  const late = { ...broker, entryTime: new Date("2026-08-20T01:00:00Z") };
  const score = (day: string) =>
    rankMatchCandidates(late, [candidate({ date: new Date(`${day}T00:00:00Z`) })])[0]?.score ?? 0;
  expect(score("2026-08-19")).toBeGreaterThan(score("2026-08-20"));
});
