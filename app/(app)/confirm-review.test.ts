import { beforeEach, expect, it, vi } from "vitest";

const tx = vi.hoisted(() => ({
  brokerTrade: { findMany: vi.fn(), updateMany: vi.fn() },
  dailyPrep: { findMany: vi.fn() },
  trade: { create: vi.fn() },
}));
const tags = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUserId: async () => "u" }));
vi.mock("@/lib/auth/assert-owns", () => ({ assertOwnsTrade: async (_u: string, id: string) => id }));
vi.mock("@/lib/journal/trade-tags", () => ({ replaceTradeTags: tags }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: (run: (c: typeof tx) => unknown) => run(tx) } }));

import { confirmReview, type ReviewInput } from "./journal/review/actions";

const position = (id: string, baseAsset = "BTC") => ({
  id, source: "OKX", instrument: `${baseAsset}-USDT-SWAP`, baseAsset, direction: "LONG", quantity: 1, entryPrice: 1, exitPrice: 2,
  entryTime: new Date("2026-08-12T14:00:00Z"), exitTime: new Date("2026-08-12T15:00:00Z"),
  session: "NY_AM", quarter90: "Q3", netPnl: 5, riskUsd: null,
});
const input: ReviewInput = { positionIds: ["a", "b"], setupType: "REVERSAL", planFollowed: "NO", mistakes: ["FOMO"] };

beforeEach(() => {
  vi.clearAllMocks();
  tx.brokerTrade.findMany.mockResolvedValue([position("a"), position("b")]);
  tx.brokerTrade.updateMany.mockResolvedValue({ count: 2 });
  tx.dailyPrep.findMany.mockResolvedValue([]);
  tx.trade.create.mockResolvedValue({ id: "t" });
});

it("writes one journal entry for the group, ungraded, and links every position", async () => {
  expect(await confirmReview(input)).toEqual({ ok: true });
  expect(tx.trade.create.mock.calls[0][0].data).toMatchObject({
    userId: "u", pnlCurrency: 10, result: "WIN", planFollowed: "NO", goStatusAtEntry: "NO_CHECKLIST", processGrade: "UNREVIEWED",
  });
  expect(tx.brokerTrade.updateMany.mock.calls[0][0]).toEqual({ where: { id: { in: ["a", "b"] }, userId: "u", tradeId: null }, data: { tradeId: "t" } });
  expect(tags.mock.calls[0][3]).toEqual({ mistakes: ["FOMO"], positives: [] });
});

it("writes nothing for positions that are gone, already linked or not one group", async () => {
  tx.brokerTrade.findMany.mockResolvedValue([position("a")]);
  expect((await confirmReview(input)).ok).toBe(false);
  tx.brokerTrade.findMany.mockResolvedValue([position("a"), position("b", "ETH")]);
  expect((await confirmReview(input)).ok).toBe(false);
  expect((await confirmReview({ ...input, mistakes: ["<script>"] })).ok).toBe(false);
  expect(tx.trade.create).not.toHaveBeenCalled();
});

it("rolls back when a position was linked at the same moment", async () => {
  tx.brokerTrade.updateMany.mockResolvedValue({ count: 1 });
  await expect(confirmReview(input)).rejects.toThrow();
});
