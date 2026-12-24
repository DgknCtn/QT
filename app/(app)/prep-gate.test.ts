import { beforeEach, expect, it, vi } from "vitest";

/** The save actions with the real rules and the real limit lookup; only the database is faked. */
const db = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), prep: vi.fn(), trades: vi.fn() }));
const day = vi.hoisted(() => ({ now: new Date("2026-08-12T15:00:00Z") }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUserId: async () => "u", ensureUser: async () => ({ id: "u" }) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    dailyPrep: { create: db.create, updateMany: db.update, findFirst: db.prep },
    brokerTrade: { findMany: db.trades, findFirst: async () => ({ exitTime: day.now }) },
    importBatch: { findFirst: async () => null },
    user: {
      findUnique: async () => ({ maxRiskPerTrade: 0.5, dailyLossLimitUsd: 100, maxConsecutiveLosses: 0 }),
    },
  },
}));

import { saveDailyPrep, updateDailyPrep } from "./daily-prep/new/actions";
import { createEmptyPrepForm } from "./daily-prep/new/types";

function goPrep(riskPercent = "0.5") {
  const d = createEmptyPrepForm();
  Object.assign(d, { htfBias: "LONG", htfBiasExplanation: "x", goNoGoStatus: "GO" });
  Object.assign(d.entry, { entryModel: "LIMIT", entryPrice: "100", stopPrice: "90", tp1: "120", riskPercent });
  return d;
}
const today = new Date("2026-08-12T00:00:00Z");
const badDay = [{ entryTime: day.now, exitTime: day.now, netPnl: -150 }];

beforeEach(() => {
  vi.useFakeTimers({ now: day.now, toFake: ["Date"] });
  for (const fn of Object.values(db)) fn.mockReset();
  db.trades.mockResolvedValue([]);
  db.prep.mockResolvedValue({ date: today, goNoGoStatus: "WAIT" });
  return () => vi.useRealTimers();
});

it("applies the user's stored risk limit, not one from the client", async () => {
  expect(await saveDailyPrep(goPrep())).toEqual({ ok: true });
  const refused = await saveDailyPrep(goPrep("1"));
  expect(refused).toMatchObject({ ok: false, blocks: [expect.stringContaining("%0.5")] });
  expect(db.create).toHaveBeenCalledTimes(1);
});

it("refuses a new GO after the day is over, but still saves NO-GO", async () => {
  db.trades.mockResolvedValue(badDay);
  expect((await saveDailyPrep(goPrep())).ok).toBe(false);
  expect((await updateDailyPrep("p", goPrep())).ok).toBe(false);
  expect((await saveDailyPrep({ ...goPrep(), goNoGoStatus: "NO_GO" })).ok).toBe(true);
});

it("lets an earlier GO, or another day's prep, be edited after a stop-out", async () => {
  db.trades.mockResolvedValue(badDay);
  db.prep.mockResolvedValue({ date: today, goNoGoStatus: "GO" });
  expect((await updateDailyPrep("p", goPrep())).ok).toBe(true);
  db.prep.mockResolvedValue({ date: new Date("2026-08-11T00:00:00Z"), goNoGoStatus: "WAIT" });
  expect((await updateDailyPrep("p", goPrep())).ok).toBe(true);
});
