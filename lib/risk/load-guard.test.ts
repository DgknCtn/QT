import { beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ trades: vi.fn(), limits: vi.fn(), last: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: { brokerTrade: { findMany: db.trades, findFirst: db.last }, user: { findUnique: db.limits } },
}));

import { loadGuard } from "./load-guard";

const now = new Date("2026-12-24T18:00:00Z");
beforeEach(() => {
  db.trades.mockReset().mockResolvedValue([]);
  db.limits.mockReset().mockResolvedValue({ dailyLossLimitUsd: 100, maxConsecutiveLosses: 0 });
  db.last.mockReset().mockResolvedValue({ exitTime: new Date("2026-12-24T17:00:00Z") });
});

it("is never green on 77-day-old data", async () => {
  expect((await loadGuard("u", now)).status).toBe("OPEN");
  db.last.mockResolvedValue({ exitTime: new Date("2026-10-08T16:29:00Z") });
  expect((await loadGuard("u", now)).status).toBe("STALE");
});

it.each(["trades", "limits", "last"] as const)("reports ERROR when the %s query fails", async (query) => {
  db[query].mockRejectedValue(new Error("db down"));
  expect((await loadGuard("u", now)).status).toBe("ERROR");
});
