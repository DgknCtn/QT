import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** The paths where a stored instant, a calendar day and an ET wall time meet. */
const db = vi.hoisted(() => ({ events: vi.fn(), saveEvent: vi.fn(), createPrep: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prep/load-go-context", () => ({
  loadGoContext: async () => ({ maxRiskPerTrade: 1, guardStatus: null }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {} }));
vi.mock("@/lib/auth", () => ({
  requireUserId: async () => "u",
  ensureUser: async () => ({ id: "u", role: "STUDENT" }),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    economicEvent: { findMany: db.events, create: db.saveEvent, updateMany: db.saveEvent },
    dailyPrep: { create: db.createPrep },
  },
}));

import { getCalendarEventsForDate, saveDailyPrep } from "./daily-prep/new/actions";
import { saveEvent } from "./calendar/actions";
import { createEmptyPrepForm } from "./daily-prep/new/types";
import { checkHardBlocks } from "@/lib/prep/go-rules";
import { toZonedInput } from "@/lib/time/format";

const cpi = (iso: string, extra = {}) => ({
  id: "cpi", eventName: "CPI", dateTime: new Date(iso), currency: "USD", impact: "HIGH",
  userRiskTag: "NO_TRADE_WINDOW", noTradeBeforeMinutes: null, noTradeAfterMinutes: null, ...extra,
});

const CTX = { maxRiskPerTrade: 1, guardStatus: null };
const INITIAL_DATA = createEmptyPrepForm();

/** What the wizard builds when the user adds a calendar event, then plans an entry. */
async function prepWithEntry(day: string, entryTime: string) {
  const [item] = await getCalendarEventsForDate(day);
  const { timeStr, userRiskTag, ...rest } = item;
  return {
    ...INITIAL_DATA,
    newsEvents: [{ ...rest, time: timeStr, riskTag: userRiskTag ?? "", notes: "" }],
    entry: { ...INITIAL_DATA.entry, entryModel: "LIMIT", plannedEntryTime: entryTime },
  };
}
const newsBlock = (blocks: string[]) => blocks.find((b) => b.includes("CPI"));

beforeEach(() => {
  for (const fn of Object.values(db)) fn.mockReset().mockResolvedValue({ id: "x" });
});
afterEach(() => vi.useRealTimers());

describe("news no-trade window", () => {
  it.each([
    ["summer", "2026-08-12", "2026-08-12T12:30:00Z"],
    ["winter", "2026-12-10", "2026-12-10T13:30:00Z"],
  ])("blocks an 08:35 ET entry around 08:30 ET CPI in %s", async (_season, day, iso) => {
    db.events.mockResolvedValue([cpi(iso)]);
    expect((await getCalendarEventsForDate(day))[0].timeStr).toBe("08:30");
    expect(newsBlock(checkHardBlocks(await prepWithEntry(day, "08:35"), CTX))).toBeTruthy();
    expect(newsBlock(checkHardBlocks(await prepWithEntry(day, "12:35"), CTX))).toBeUndefined();
  });

  it("uses the event's own window when it has one", async () => {
    db.events.mockResolvedValue([
      cpi("2026-08-12T12:30:00Z", { noTradeBeforeMinutes: 5, noTradeAfterMinutes: 60 }),
    ]);
    const blocked = async (t: string) => !!newsBlock(checkHardBlocks(await prepWithEntry("2026-08-12", t), CTX));
    expect(await blocked("08:20")).toBe(false);
    expect(await blocked("08:25")).toBe(true);
    expect(await blocked("09:30")).toBe(true);
    expect(await blocked("09:31")).toBe(false);
  });
});

it("asks for exactly the ET day the prep belongs to", async () => {
  db.events.mockResolvedValue([]);
  await getCalendarEventsForDate("2026-08-12");
  const { gte, lte } = db.events.mock.calls[0][0].where.dateTime;
  expect(gte.toISOString()).toBe("2026-08-12T04:00:00.000Z");
  expect(lte.toISOString()).toBe("2026-08-13T03:59:59.999Z");
});

describe("calendar form", () => {
  it.each(["2026-08-12T12:30:00.000Z", "2026-12-10T13:30:00.000Z", "2026-08-13T02:15:00.000Z"])(
    "saving %s unchanged keeps the same instant",
    async (iso) => {
      const { date, time } = toZonedInput(new Date(iso), "America/New_York");
      const form = new FormData();
      Object.entries({ id: "e1", date, time, currency: "USD", eventName: "CPI", impact: "HIGH" })
        .forEach(([k, v]) => form.set(k, v));
      await saveEvent(form);
      expect(db.saveEvent.mock.calls[0][0].data.dateTime.toISOString()).toBe(iso);
    }
  );
});

it("files a prep made at 20:30 ET under that ET day", async () => {
  vi.useFakeTimers({ now: new Date("2026-08-13T00:30:00Z") });
  await saveDailyPrep({ ...INITIAL_DATA, goNoGoStatus: "WAIT" });
  expect(db.createPrep.mock.calls[0][0].data.date.toISOString()).toBe("2026-08-12T00:00:00.000Z");
});
