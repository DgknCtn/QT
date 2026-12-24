import { createHash } from "crypto";
import { beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  brokerTrade: { createMany: vi.fn(), deleteMany: vi.fn() },
  importBatch: { create: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/auth", () => ({ requireUserId: async () => "u" }));
vi.mock("@/lib/prisma", () => ({
  prisma: { ...db, $transaction: async (x: unknown) => (typeof x === "function" ? x(db) : Promise.all(x as [])) },
}));

import { commitImport, undoImport } from "./trade-log/actions";
import { parseBrokerFile } from "./trade-log/parse-file";

const binance = [
  "Uid,Time,Symbol,Side,Price,Quantity,Fee,Realized Profit,Trade ID",
  "1,2026-08-10 10:00:00,BTCUSDT,BUY,100,1,0.001BNB,0,11",
  "1,2026-08-10 11:00:00,BTCUSDT,SELL,110,1,0.001BNB,10,12",
].join("\n");
const parsed = parseBrokerFile(binance, "BINANCE_FUTURES", 3);
const file = {
  source: "BINANCE_FUTURES" as const, name: "a.csv", hash: "a".repeat(64), timeZone: "UTC+3",
  coveredFrom: parsed.meta!.coveredFrom!, coveredUntil: parsed.meta!.coveredUntil!, warnings: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  db.importBatch.create.mockResolvedValue({ id: "b1" });
  db.brokerTrade.createMany.mockResolvedValue({ count: 1 });
  db.brokerTrade.deleteMany.mockResolvedValue({ count: 1 });
});

it("keeps the BNB fee and its warning on the saved position, tied to the import", async () => {
  expect(await commitImport(parsed.rows, file)).toEqual({ ok: true, imported: 1, skipped: 0 });
  expect(db.brokerTrade.createMany.mock.calls[0][0].data[0]).toMatchObject({
    importBatchId: "b1", costDataIncomplete: true, uncountedFees: { BNB: 0.002 }, netPnl: 10,
  });
  expect(db.importBatch.create.mock.calls[0][0].data.coveredUntil).toEqual(new Date("2026-08-10T08:00:00Z"));
});

it("does not let a file claim to cover the future", async () => {
  await commitImport(parsed.rows, { ...file, coveredUntil: "2999-01-01T00:00:00Z" });
  expect(db.importBatch.create.mock.calls[0][0].data.coveredUntil.getTime()).toBeLessThanOrEqual(Date.now());
});

it("answers bad data with a reason and saves nothing", async () => {
  const res = await commitImport([{ ...parsed.rows[0], netPnl: Infinity }], file);
  expect(res).toMatchObject({ ok: false, error: expect.stringContaining("netPnl") });
  expect((await commitImport(parsed.rows, { ...file, source: "OKX" })).ok).toBe(false);
  expect(db.importBatch.create).not.toHaveBeenCalled();
});

it("undoes only the user's own import", async () => {
  expect(await undoImport("b1")).toEqual({ deleted: 1 });
  expect(db.brokerTrade.deleteMany).toHaveBeenCalledWith({ where: { userId: "u", importBatchId: "b1" } });
  expect(db.importBatch.deleteMany).toHaveBeenCalledWith({ where: { userId: "u", id: "b1" } });
});

it("stores Tradovate positions under the same key as before, separate per user", async () => {
  const csv = ["Account,Contract,B/S,avgPrice,filledQty,Fill Time",
    "A,MNQZ6,Buy,100,1,2026-08-10T14:00:00Z", "A,MNQZ6,Sell,110,1,2026-08-10T14:05:00Z"].join("\n");
  await commitImport(parseBrokerFile(csv, "TRADOVATE").rows, { ...file, source: "TRADOVATE" });
  const old = createHash("sha256")
    .update("u|A|MNQ|2026-08-10T14:00:00.000Z|2026-08-10T14:05:00.000Z|1").digest("hex");
  expect(db.brokerTrade.createMany.mock.calls[0][0].data[0].externalRef).toBe(old);
});
