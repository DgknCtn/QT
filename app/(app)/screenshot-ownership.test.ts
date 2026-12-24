import { beforeEach, describe, expect, it, vi } from "vitest";

/** Image references arrive from the browser, so every save must vet them. */
const db = vi.hoisted(() => ({
  playbook: vi.fn(),
  screenshot: vi.fn(),
  trade: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {}, notFound: () => {} }));
vi.mock("@/lib/auth", () => ({
  getSessionUser: async () => ({ id: "user-a" }),
  requireUserId: async () => "user-a",
  ensureUser: async () => ({ id: "user-a" }),
}));
vi.mock("@/lib/schemas/trade", () => ({ assertValidTrade: () => {} }));
vi.mock("@/lib/auth/assert-owns", () => ({ assertOwnsDailyPrep: async () => null }));
vi.mock("@/lib/prisma", () => {
  const client = {
    playbookEntry: { create: db.playbook, update: db.playbook },
    screenshot: { create: db.screenshot, createMany: db.screenshot },
    trade: { create: db.trade, update: db.trade, findFirst: async () => ({ id: "t1" }) },
    tag: { upsert: async () => ({ id: "tag" }) },
    tradeTag: { create: async () => ({}), deleteMany: async () => ({}), createMany: async () => ({}) },
  };
  return {
    prisma: {
      ...client,
      $transaction: async (arg: unknown) =>
        typeof arg === "function" ? arg(client) : Promise.all(arg as Promise<unknown>[]),
    },
  };
});

import { savePlaybook } from "./playbook/actions";
import { saveTrade } from "./journal/new/actions";
import { updateTrade } from "./journal/[id]/actions";

const PUBLIC = "https://x.supabase.co/storage/v1/object/public/screenshots/";
const form = { date: "2026-08-10", instrument: "NQ", direction: "LONG", result: "WIN" };
const playbook = (imageUrls: string[]) => ({
  title: "t", category: "SSMT", description: "", conditions: [], management: [],
  invalidation: [], notes: "", isActive: true, imageUrls,
});

const saves: [string, (ref: string) => Promise<unknown>][] = [
  ["savePlaybook", (ref) => savePlaybook(null, playbook([ref]))],
  ["saveTrade", (ref) => saveTrade(form, [{ url: ref, type: "ENTRY" }])],
  ["updateTrade", (ref) => updateTrade("t1", form, [{ url: ref, type: "ENTRY" }])],
];

beforeEach(() => {
  db.playbook.mockReset().mockResolvedValue({ id: "p1" });
  db.screenshot.mockReset().mockResolvedValue({});
  db.trade.mockReset().mockResolvedValue({ id: "t1" });
});

describe.each(saves)("%s", (name, save) => {
  it.each([
    ["another user's path", "user-b/1.png"],
    ["another user's public URL", PUBLIC + "user-b/1.png"],
    ["a path that climbs out of the folder", "user-a/../user-b/1.png"],
    ["an unrelated URL", "https://evil.example/x.png"],
  ])("rejects %s before writing anything", async (_label, ref) => {
    await expect(save(ref)).rejects.toThrow("Geçersiz görsel");
    expect(db.playbook).not.toHaveBeenCalled();
    expect(db.trade).not.toHaveBeenCalled();
    expect(db.screenshot).not.toHaveBeenCalled();
  });

  it.each([["a path", "user-a/1.png"], ["a legacy public URL", PUBLIC + "user-a/1.png"]])(
    "stores the owner's %s as a path",
    async (_label, ref) => {
      await save(ref);
      const write = name === "savePlaybook" ? db.playbook : db.screenshot;
      const saved = JSON.stringify(write.mock.calls);
      expect(saved).toContain('"user-a/1.png"');
      expect(saved).not.toContain("https://");
    }
  );
});
