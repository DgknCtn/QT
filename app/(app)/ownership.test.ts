import { readdirSync, readFileSync } from "node:fs";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startTestDatabase } from "@/lib/test-database";
import { createEmptyPrepForm } from "./daily-prep/new/types";

/**
 * Two traders, one database. The attacker calls every server action with the
 * victim's ids; the victim's rows, and those only an admin may change, must be
 * the same afterwards.
 */
const ctx = vi.hoisted(() => ({ prisma: null as unknown, userId: "attacker" }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {}, notFound: () => { throw new Error("not found"); } }));
vi.mock("@/lib/prisma", () => ({
  prisma: new Proxy({}, { get: (_t, key) => (ctx.prisma as Record<PropertyKey, unknown>)[key] }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: ctx.userId, email: `${ctx.userId}@example.com`, user_metadata: {} } } }),
      signInWithPassword: async () => ({ data: { user: null }, error: { code: "invalid_credentials" } }),
    },
  }),
}));

import * as accounts from "./accounts/actions";
import * as analytics from "./analytics/actions";
import * as calendar from "./calendar/actions";
import * as prepList from "./daily-prep/actions";
import * as prep from "./daily-prep/new/actions";
import * as goals from "./goals/actions";
import * as trade from "./journal/[id]/actions";
import * as newTrade from "./journal/new/actions";
import * as review from "./journal/review/actions";
import * as knowledge from "./knowledge/actions";
import * as levels from "./levels/actions";
import * as mentorship from "./mentorship/actions";
import * as notion from "./notion/actions";
import * as playbook from "./playbook/actions";
import * as settings from "./settings/actions";
import * as broker from "./trade-log/actions";
import * as weekly from "./weekly-review/actions";

const form = (values: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
};
const tradeForm = { date: "2026-08-10", instrument: "HACK", direction: "LONG", result: "WIN" };
const accountForm = {
  firmName: "HACK", phase: "1", startingBalance: "1", currentEquity: "1", profitTarget: "1", maxDailyLoss: "1", maxTotalLoss: "1",
  drawdownMode: "STATIC", dailyLossBase: "DAY_START", status: "ACTIVE", startDate: "2026-08-10",
};
const levelForm = { instrument: "HACK", marketGroup: "INDICES", levelType: "TDO", price: "1", timeframe: "DAILY", status: "ACTIVE" };
const eventForm = { date: "2026-08-10", time: "08:30", currency: "USD", eventName: "HACK", impact: "HIGH" };
const playbookForm = { title: "HACK", category: "x", description: "", conditions: [], management: [], invalidation: [], notes: "", imageUrls: [], isActive: true };
const V = "victim-row";

/** Every action that is given a row to act on, aimed at the victim's. */
const attacks: Record<string, () => Promise<unknown>> = {
  saveAccount: () => accounts.saveAccount(V, form(accountForm)),
  deleteAccount: () => accounts.deleteAccount(V),
  advancePhase: () => accounts.advancePhase(V),
  logEquity: () => accounts.logEquity(V, form({ date: "2026-08-10", equity: "1" })),
  deleteExperiment: () => analytics.deleteExperiment(V),
  saveEvent: () => calendar.saveEvent(form({ ...eventForm, id: V })),
  deleteEvent: () => calendar.deleteEvent(V),
  deleteDailyPrep: () => prepList.deleteDailyPrep(V),
  updateDailyPrep: () => prep.updateDailyPrep(V, { ...createEmptyPrepForm(), notes: "HACK" }),
  deleteGoal: () => goals.deleteGoal(V),
  deleteTrade: () => trade.deleteTrade(V),
  updateTrade: () => trade.updateTrade(V, tradeForm, []),
  saveTrade: () => newTrade.saveTrade({ ...tradeForm, dailyPrepId: V }, []),
  confirmReview: () => review.confirmReview({ positionIds: [V], setupType: "REVERSAL", planFollowed: "YES", mistakes: [] } as never),
  linkReview: () => review.linkReview([V], V),
  saveLevel: () => levels.saveLevel(V, form(levelForm)),
  deleteLevel: () => levels.deleteLevel(V),
  toggleLevelStatus: () => levels.toggleLevelStatus(V, "ACTIVE"),
  savePlaybook: () => playbook.savePlaybook(V, playbookForm),
  deletePlaybook: () => playbook.deletePlaybook(V),
  undoImport: () => broker.undoImport(V),
  deleteBrokerTrade: () => broker.deleteBrokerTrade(V),
  updateBrokerTradeDetails: () => broker.updateBrokerTradeDetails(V, { riskUsd: 1, journalNote: "HACK", chartUrl: null }),
  getMatchCandidates: () => broker.getMatchCandidates(V),
  linkBrokerTradeToJournal: () => broker.linkBrokerTradeToJournal(V, V),
  // Their own progress on shared lessons and concepts: the victim keeps theirs.
  saveMyNotes: () => knowledge.saveMyNotes(V, "HACK"),
  updateConfidence: () => knowledge.updateConfidence(V, "LEARNING" as never),
  markLessonComplete: () => mentorship.markLessonComplete(V),
  unmarkLessonComplete: () => mentorship.unmarkLessonComplete(V),
};

/** Only an admin may call these; anyone else must be refused. */
const adminOnly: Record<string, () => Promise<unknown>> = {
  saveConcept: () => knowledge.saveConcept(form({ id: V, title: "HACK", category: "QT_BASICS" })),
  deleteConcept: () => knowledge.deleteConcept(V),
  approveMentee: () => mentorship.approveMentee("victim"),
  rejectMentee: () => mentorship.rejectMentee("victim"),
  saveCourse: () => mentorship.saveCourse(form({ id: V, title: "HACK" })),
  deleteCourse: () => mentorship.deleteCourse(V),
  toggleCoursePublished: () => mentorship.toggleCoursePublished(V, true),
  saveChapter: () => mentorship.saveChapter(form({ id: V, courseId: V, title: "HACK" })),
  deleteChapter: () => mentorship.deleteChapter(V, V),
  saveLesson: () => mentorship.saveLesson(form({ id: V, chapterId: V, courseId: V, title: "HACK" })),
  deleteLesson: () => mentorship.deleteLesson(V, V),
  saveResource: () => mentorship.saveResource(form({ title: "HACK", type: "LINK", url: "https://example.com" })),
  deleteResource: () => mentorship.deleteResource(V),
  addMentorNote: () => mentorship.addMentorNote("victim", form({ content: "HACK" })),
  deleteMentorNote: () => mentorship.deleteMentorNote(V, "victim"),
  setUserRole: () => mentorship.setUserRole("attacker", "ADMIN"),
  saveNotionPage: () => notion.saveNotionPage(form({ title: "HACK", url: "https://example.com" })),
  deleteNotionPage: () => notion.deleteNotionPage(V),
};

/** Given nothing that names a row: they can only reach the caller's own. */
const ownRowsOnly: Record<string, () => Promise<unknown>> = {
  startExperiment: () => analytics.startExperiment(form({ session: "ASIA", quarter: "" })),
  getCalendarEventsForDate: () => prep.getCalendarEventsForDate("2026-08-10"),
  getLastPrepCarryOver: () => prep.getLastPrepCarryOver(),
  getTrueOpenLevels: () => prep.getTrueOpenLevels(),
  saveDailyPrep: () => prep.saveDailyPrep(createEmptyPrepForm()),
  saveGoal: () => goals.saveGoal(form({ year: "2026", month: "8", targetR: "99" })),
  requestMenteeAccess: () => mentorship.requestMenteeAccess(),
  saveSettings: () => settings.saveSettings({ error: "", success: false }, form({ maxRiskPerTrade: "9", timezone: "UTC", name: "x" })),
  saveRiskLimits: () => settings.saveRiskLimits({ error: "", success: false }, form({ dailyLossLimitUsd: "9", maxConsecutiveLosses: "9" })),
  deleteMyAccount: () => settings.deleteMyAccount("wrong"),
  confirmNoTrades: () => broker.confirmNoTrades(),
  commitImport: () => broker.commitImport([], {} as never),
  saveWeeklyReview: () => weekly.saveWeeklyReview("2026-08-10", { wentWell: "HACK", toImprove: "", nextFocus: "", commitment: "", overallRating: 1 }),
};

let database: Awaited<ReturnType<typeof startTestDatabase>>;
let prisma: PrismaClient;
let before: string;

/** Everything in the database that is not the attacker's own. */
async function othersRows(): Promise<string> {
  const { rows: tables } = await database.db.query<{ name: string; own: boolean }>(
    `select t.tablename as name, exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t.tablename and c.column_name = 'userId') as own
     from pg_tables t where t.schemaname = 'public' and t.tablename <> '_prisma_migrations' order by 1`
  );
  const all: Record<string, unknown> = {};
  for (const { name, own } of tables) {
    const mine = own ? `where "userId" is distinct from 'attacker'` : name === "users" ? "where id <> 'attacker'" : "";
    // Tags of a trade carry no owner of their own; follow the trade.
    if (name === "trade_tags") continue;
    all[name] = (await database.db.query(`select row_to_json(x)::text as row from "${name}" x ${mine} order by 1`)).rows;
  }
  return JSON.stringify(all);
}

beforeAll(async () => {
  database = await startTestDatabase();
  prisma = database.prisma;
  ctx.prisma = prisma;
  const userId = "victim";
  const id = V;
  const date = new Date("2026-08-10");
  const market = { marketGroup: "INDICES", triad: "NQ_ES_YM", session: "NY_AM" } as const;
  await prisma.user.createMany({ data: [{ id: "attacker", email: "attacker@example.com" }, { id: userId, email: "victim@example.com" }] });
  await prisma.dailyPrep.create({ data: { id, userId, date, ...market, primaryInstrument: "NQ" } });
  await prisma.trade.create({ data: { id, userId, dailyPrepId: id, date, ...market, instrument: "NQ", direction: "LONG", setupType: "CUSTOM", entryModel: "MARKET", result: "WIN" } });
  await prisma.importBatch.create({ data: { id, userId, source: "OKX", fileName: "a.csv", fileHash: "h", timeZone: "UTC+3", importedCount: 1, skippedCount: 0 } });
  await prisma.brokerTrade.create({
    data: { id, userId, importBatchId: id, source: "OKX", externalRef: "r", instrument: "NQ", direction: "LONG", quantity: 1, entryPrice: 1, exitPrice: 2, entryTime: date, exitTime: date, netPnl: 1 },
  });
  await prisma.fundedAccount.create({
    data: { id, userId, firmName: "F", phase: 1, startingBalance: 100, currentEquity: 200, profitTarget: 1, maxDailyLoss: 90, maxTotalLoss: 90, startDate: date },
  });
  await prisma.level.create({ data: { id, userId, instrument: "NQ", marketGroup: "INDICES", levelType: "TDO", price: 1, timeframe: "DAILY" } });
  await prisma.playbookEntry.create({ data: { id, userId, title: "P", category: "C" } });
  await prisma.monthlyGoal.create({ data: { id, userId, year: 2026, month: 8 } });
  await prisma.weeklyReview.create({ data: { id, userId, weekStart: date, wentWell: "W" } });
  await prisma.experiment.create({ data: { id, userId, session: "ASIA" } });
  await prisma.economicEvent.create({ data: { id, userId, dateTime: date, currency: "USD", eventName: "CPI", impact: "HIGH" } });
  await prisma.notionPage.create({ data: { id, title: "N", url: "https://example.com" } });
  await prisma.concept.create({ data: { id, title: "C", category: "QT_BASICS" } });
  await prisma.conceptProgress.create({ data: { userId, conceptId: id, userNotes: "mine" } });
  await prisma.menteeProfile.create({ data: { id, userId } });
  await prisma.course.create({ data: { id, title: "K", chapters: { create: { id, title: "B", lessons: { create: { id, title: "D" } } } } } });
  before = await othersRows();
}, 60_000);

afterAll(() => database?.stop());
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it("knows every server action, so a new one cannot go untested", () => {
  const exported = readdirSync("app/(app)", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith("actions.ts")).flatMap((file) =>
    [...readFileSync(`app/(app)/${file}`, "utf8").matchAll(/export async function (\w+)/g)].map((m) => m[1])
  );
  expect([...exported].sort()).toEqual([...Object.keys(attacks), ...Object.keys(adminOnly), ...Object.keys(ownRowsOnly)].sort());
});

describe("someone else's rows", () => {
  it.each(Object.entries({ ...attacks, ...ownRowsOnly }))("survive %s", async (_name, call) => {
    await call().catch(() => {});
    expect(await othersRows()).toBe(before);
  });

  it("are not shown either", async () => {
    await expect(broker.getMatchCandidates(V)).rejects.toThrow("bulunamadı");
    expect(await prep.getTrueOpenLevels()).toEqual({});
    expect(JSON.stringify(await prep.getCalendarEventsForDate("2026-08-10"))).not.toContain(V);
  });
});

describe("admin actions refuse everyone else", () => {
  it.each(Object.entries(adminOnly))("%s", async (_name, call) => {
    await expect(call()).rejects.toThrow("Not authorized");
    expect(await othersRows()).toBe(before);
  });

  it("and leave the caller's role alone", async () => {
    expect((await prisma.user.findUniqueOrThrow({ where: { id: "attacker" } })).role).toBe("STUDENT");
  });
});

it("the same calls do work for the owner, so the test proves something", async () => {
  ctx.userId = "victim";
  await levels.deleteLevel(V);
  expect(await othersRows()).not.toBe(before);
});
