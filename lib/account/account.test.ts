import { Prisma } from "@prisma/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startTestDatabase } from "@/lib/test-database";

const ctx = vi.hoisted(() => ({ prisma: null as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: new Proxy({}, { get: (_t, key) => (ctx.prisma as Record<PropertyKey, unknown>)[key] }),
}));

import { deleteUserCompletely } from "./delete";
import { collectUserData } from "./export";

let database: Awaited<ReturnType<typeof startTestDatabase>>;
beforeAll(async () => {
  database = await startTestDatabase();
  ctx.prisma = database.prisma;
}, 60_000);
afterAll(() => database?.stop());

beforeEach(async () => {
  await database.prisma.user.deleteMany();
  for (const id of ["leaving", "staying"]) {
    await database.prisma.user.create({
      data: {
        id, email: `${id}@example.com`,
        playbookEntries: { create: { title: id, category: "C" } },
        economicEvents: { create: { dateTime: new Date(), currency: "USD", eventName: id, impact: "HIGH" } },
      },
    });
  }
});

/** A stand-in for Supabase holding files by path. */
function fakeAdmin(files: string[], options: { failRemove?: boolean } = {}) {
  const left = new Set(files);
  const deleteUser = vi.fn(async () => ({ error: null }));
  const bucket = {
    list: async (folder: string, { limit, offset }: { limit: number; offset: number }) => {
      const names = new Map<string, string | null>();
      for (const f of left) {
        if (!f.startsWith(`${folder}/`)) continue;
        const [name, ...rest] = f.slice(folder.length + 1).split("/");
        names.set(name, rest.length > 0 ? null : f);
      }
      return { data: [...names].map(([name, id]) => ({ name, id })).slice(offset, offset + limit), error: null };
    },
    remove: async (paths: string[]) => {
      if (options.failRemove) return { error: new Error("storage is down") };
      paths.forEach((p) => left.delete(p));
      return { error: null };
    },
  };
  return { left, deleteUser, client: { storage: { from: () => bucket }, auth: { admin: { deleteUser } } } as unknown as SupabaseClient };
}

describe("export", () => {
  it("covers every table that names an owner", async () => {
    const owned = Prisma.dmmf.datamodel.models
      .filter((m) => m.fields.some((f) => f.name === "userId" || f.name === "menteeId"))
      .map((m) => m.name[0].toLowerCase() + m.name.slice(1));
    expect(Object.keys(await collectUserData("leaving")).sort()).toEqual([...owned, "user"].sort());
  });

  it("holds that person's rows and nobody else's", async () => {
    const json = JSON.stringify(await collectUserData("leaving"));
    expect(json).toContain("leaving@example.com");
    expect(json).not.toContain("staying");
  });
});

describe("deleting an account", () => {
  it("removes files, rows and login, and leaves the other person whole", async () => {
    const mine = Array.from({ length: 230 }, (_, i) => `leaving/${i}.png`);
    const admin = fakeAdmin([...mine, "leaving/old/a.png", "staying/1.png"]);
    await deleteUserCompletely(admin.client, "leaving");
    expect([...admin.left]).toEqual(["staying/1.png"]);
    expect(admin.deleteUser).toHaveBeenCalledWith("leaving");
    expect(JSON.stringify(await collectUserData("leaving"))).not.toContain("leaving");
    expect((await collectUserData("staying")).playbookEntry).toHaveLength(1);
    expect((await collectUserData("staying")).economicEvent).toHaveLength(1);
  });

  it("keeps rows and login when files cannot be removed, so it can be tried again", async () => {
    const admin = fakeAdmin(["leaving/1.png"], { failRemove: true });
    await expect(deleteUserCompletely(admin.client, "leaving")).rejects.toThrow("storage is down");
    expect((await collectUserData("leaving")).user).not.toBeNull();
    expect(admin.deleteUser).not.toHaveBeenCalled();
  });

  it("refuses an empty id", async () => {
    await expect(deleteUserCompletely(fakeAdmin(["staying/1.png"]).client, "")).rejects.toThrow();
  });
});
