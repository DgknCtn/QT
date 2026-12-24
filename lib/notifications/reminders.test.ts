import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, dueReminders, type NotifPrefs, type ReminderFacts } from "./reminders";

const now = new Date(2026, 7, 12, 9, 0);
const inMinutes = (m: number) => new Date(now.getTime() + m * 60_000).toISOString();
const facts = (o: Partial<ReminderFacts> = {}): ReminderFacts => ({ prepMissing: true, waiting: 3, events: [], ...o });
const due = (prefs: Partial<NotifPrefs>, f: ReminderFacts | null = facts(), fired: string[] = [], at = now) =>
  dueReminders({ ...DEFAULT_PREFS, ...prefs }, f, at, new Set(fired));

describe("dueReminders", () => {
  it("is silent by default", () => {
    expect(due({}, facts({ events: [{ id: "e", name: "CPI", at: inMinutes(5) }] }))).toEqual([]);
  });

  it("reminds of the prep only when it is missing, once a day, after the chosen time", () => {
    const prefs = { dailyEnabled: true, dailyTime: "08:30" };
    const [first] = due(prefs);
    expect(first.url).toBe("/daily-prep/new");
    expect(due(prefs, facts(), [first.key])).toEqual([]);
    expect(due(prefs, facts({ prepMissing: false }))).toEqual([]);
    expect(due({ ...prefs, dailyTime: "09:30" })).toEqual([]);
  });

  it("warns of high impact news within 15 minutes, once per event, never afterwards", () => {
    const events = [{ id: "a", name: "CPI", at: inMinutes(15) }, { id: "b", name: "FOMC", at: inMinutes(16) }, { id: "c", name: "PPI", at: inMinutes(-1) }];
    const found = due({ newsEnabled: true }, facts({ events }));
    expect(found.map((r) => r.body)).toEqual(["CPI, 15 dakika sonra."]);
    expect(due({ newsEnabled: true }, facts({ events }), [found[0].key])).toEqual([]);
  });

  it("reminds of waiting reviews only when there are some", () => {
    const prefs = { reviewEnabled: true, reviewTime: "08:00" };
    expect(due(prefs)[0].body).toBe("3 kart inceleme bekliyor.");
    expect(due(prefs, facts({ waiting: 0 }))).toEqual([]);
  });

  it("stays silent about what it could not look up", () => {
    expect(due({ dailyEnabled: true, reviewEnabled: true, reviewTime: "08:00", newsEnabled: true }, null)).toEqual([]);
    expect(due({ weeklyEnabled: true, weeklyDay: now.getDay(), weeklyTime: "08:00" }, null)).toHaveLength(1);
  });
});
