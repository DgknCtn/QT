import { beforeEach, expect, it, vi } from "vitest";

/** `outside` throws on any write, so a write that skips the transaction fails the test. */
const tx = vi.hoisted(() => ({
  trade: { update: vi.fn() },
  tradeTag: { deleteMany: vi.fn(), createMany: vi.fn() },
  tag: { createMany: vi.fn(), findMany: vi.fn() },
  screenshot: { createMany: vi.fn() },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUserId: async () => "u" }));
vi.mock("@/lib/auth/assert-owns", () => ({ assertOwnsDailyPrep: async () => null }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    trade: { findFirst: async () => ({ id: "t" }) },
    $transaction: async (run: (client: typeof tx) => unknown) => run(tx),
  },
}));

import { updateTrade } from "./journal/[id]/actions";

const form = { date: "2026-08-12", result: "LOSS", mistakeTags: ["FOMO", "FOMO"], positiveTags: ["FOMO", "Patient"] };

beforeEach(() => {
  vi.clearAllMocks();
  tx.tag.findMany.mockResolvedValue([{ id: "1" }, { id: "2" }]);
});

it("writes the trade and its tags in one transaction, each tag once", async () => {
  await updateTrade("t", form, []);
  expect(tx.trade.update).toHaveBeenCalledTimes(1);
  expect(tx.tag.createMany.mock.calls[0][0].data).toEqual([
    { userId: "u", name: "FOMO", category: "MISTAKE" },
    { userId: "u", name: "Patient", category: "POSITIVE" },
  ]);
  expect(tx.tradeTag.createMany.mock.calls[0][0].data).toHaveLength(2);
});

it("fails as a whole when the tags cannot be saved", async () => {
  tx.tradeTag.createMany.mockRejectedValueOnce(new Error("db down"));
  await expect(updateTrade("t", form, [])).rejects.toThrow("db down");
});
