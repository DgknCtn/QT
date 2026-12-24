import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Runs the real pages and queries as three different visitors. The signed-URL
 * and database mocks double as leak detectors: a denied visitor must be turned
 * away before either one is touched.
 */
const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  role: "STUDENT" as "STUDENT" | "ADMIN",
}));
const db = vi.hoisted(() => ({ read: vi.fn() }));
const signUrls = vi.hoisted(() => vi.fn(async () => ({ "a.png": "https://signed" })));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); },
  notFound: () => { throw new Error("NOT_FOUND"); },
  usePathname: () => "/",
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }),
}));
vi.mock("@/lib/supabase/market-research-storage", () => ({ createSignedAttachmentUrls: signUrls }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: async () => (state.user ? { id: state.user.id, role: state.role } : null) },
    marketDay: { findUnique: db.read, findFirst: db.read, findMany: db.read },
    marketMessage: { findMany: db.read },
    marketImportRun: { findMany: db.read },
    concept: { findUnique: db.read },
    $queryRaw: db.read,
  },
}));

import * as queries from "./market-research/queries";
import TodayPage from "./market-research/today/page";
import DaysPage from "./market-research/days/page";
import DayPage from "./market-research/days/[date]/page";
import SearchPage from "./market-research/search/page";
import ImportPage from "./market-research/admin/import/page";
import NewConceptPage from "./knowledge/new/page";
import EditConceptPage from "./knowledge/[id]/edit/page";

const message = { attachments: [{ storageKey: "a.png", thumbnailStorageKey: null }] };
const messages = [message] as unknown as Parameters<typeof queries.getSignedUrlsForMessages>[0];

const reads: [string, () => unknown][] = [
  ["getSignedUrlsForMessages", () => queries.getSignedUrlsForMessages(messages)],
  ["getDayByDate", () => queries.getDayByDate(new Date("2026-08-10T00:00:00Z"))],
  ["getMostRecentDay", () => queries.getMostRecentDay()],
  ["listDays", () => queries.listDays({})],
  ["searchMessages", () => queries.searchMessages({ query: "nq" })],
  ["listRecentImportRuns", () => queries.listRecentImportRuns()],
];

const pages: [string, () => unknown][] = [
  ["/market-research/today", () => TodayPage()],
  ["/market-research/days", () => DaysPage({ searchParams: Promise.resolve({}) })],
  ["/market-research/days/[date]", () => DayPage({ params: Promise.resolve({ date: "2026-08-10" }) })],
  ["/market-research/search", () => SearchPage({ searchParams: Promise.resolve({}) })],
  ["/market-research/admin/import", () => ImportPage()],
  ["/knowledge/new", () => NewConceptPage()],
  ["/knowledge/[id]/edit", () => EditConceptPage({ params: Promise.resolve({ id: "c1" }) })],
];

beforeEach(() => {
  db.read.mockReset().mockResolvedValue([]);
  signUrls.mockClear();
});

describe.each([...reads, ...pages])("%s", (_name, run) => {
  it("turns a STUDENT away before reading anything", async () => {
    state.user = { id: "u1" };
    state.role = "STUDENT";
    await expect((async () => run())()).rejects.toThrow("NOT_FOUND");
    expect(db.read).not.toHaveBeenCalled();
    expect(signUrls).not.toHaveBeenCalled();
  });

  it("sends a visitor without a session to login", async () => {
    state.user = null;
    await expect((async () => run())()).rejects.toThrow("REDIRECT:/login");
    expect(db.read).not.toHaveBeenCalled();
    expect(signUrls).not.toHaveBeenCalled();
  });
});

describe("ADMIN", () => {
  beforeEach(() => {
    state.user = { id: "u1" };
    state.role = "ADMIN";
  });

  it("can read the archive and get signed URLs", async () => {
    await expect(queries.listDays({})).resolves.toEqual([]);
    await expect(queries.getSignedUrlsForMessages(messages)).resolves.toEqual({ "a.png": "https://signed" });
  });

  it("can open the search and new concept pages", async () => {
    await expect(SearchPage({ searchParams: Promise.resolve({}) })).resolves.toBeTruthy();
    await expect((async () => NewConceptPage())()).resolves.toBeTruthy();
  });
});
