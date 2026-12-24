import { beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ trades: vi.fn(), limits: vi.fn(), last: vi.fn(), batch: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: { brokerTrade: { findMany: db.trades, findFirst: db.last }, user: { findUnique: db.limits }, importBatch: { findFirst: db.batch } },
}));

import { loadGuard } from "./load-guard";

const now = new Date("2026-12-24T18:00:00Z");
beforeEach(() => {
  db.trades.mockReset().mockResolvedValue([]);
  db.limits.mockReset().mockResolvedValue({ dailyLossLimitUsd: 100, maxConsecutiveLosses: 0 });
  db.batch.mockReset().mockResolvedValue(null);
  db.last.mockReset().mockResolvedValue({ exitTime: new Date("2026-12-24T17:00:00Z") });
});

it("is never green on 77-day-old data", async () => {
  expect((await loadGuard("u", now)).status).toBe("OPEN");
  db.last.mockResolvedValue({ exitTime: new Date("2026-10-08T16:29:00Z") });
  expect((await loadGuard("u", now)).status).toBe("STALE");
});

it.each(["trades", "limits", "last", "batch"] as const)("reports ERROR when the %s query fails", async (query) => {
  db[query].mockRejectedValue(new Error("db down"));
  expect((await loadGuard("u", now)).status).toBe("ERROR");
});

it("accepts today's import, or the user's word, as cover for a day without trades", async () => {
  db.last.mockResolvedValue({ exitTime: new Date("2026-10-08T16:29:00Z") });
  db.batch.mockResolvedValue({ coveredUntil: new Date("2026-12-24T16:00:00Z") });
  expect((await loadGuard("u", now)).status).toBe("OPEN");

  db.batch.mockResolvedValue(null);
  const limits = { dailyLossLimitUsd: 100, maxConsecutiveLosses: 0 };
  db.limits.mockResolvedValue({ ...limits, noTradesUntil: new Date("2026-12-24T16:00:00Z") });
  expect((await loadGuard("u", now)).status).toBe("OPEN");
  db.limits.mockResolvedValue({ ...limits, noTradesUntil: new Date("2026-12-23T16:00:00Z") });
  expect((await loadGuard("u", now)).status).toBe("STALE");
});
