/** Reminders the open app shows. Pure, so the timing can be tested. */

export type NotifPrefs = {
  dailyEnabled: boolean;
  /** "HH:MM" in the user's own local time, like the others. */
  dailyTime: string;
  weeklyEnabled: boolean;
  /** 0 = Sunday */
  weeklyDay: number;
  weeklyTime: string;
  newsEnabled: boolean;
  reviewEnabled: boolean;
  reviewTime: string;
};

export const DEFAULT_PREFS: NotifPrefs = {
  dailyEnabled: false,
  dailyTime: "08:30",
  weeklyEnabled: false,
  weeklyDay: 0,
  weeklyTime: "19:00",
  newsEnabled: false,
  reviewEnabled: false,
  reviewTime: "21:00",
};

/** What the server knows; null while it could not be asked. */
export type ReminderFacts = {
  prepMissing: boolean;
  waiting: number;
  /** High impact events of the next hour. */
  events: { id: string; name: string; at: string }[];
};

export type Reminder = { key: string; title: string; body: string; url: string };

const NEWS_LEAD_MIN = 15;

/** Local calendar day, "YYYY-MM-DD". */
function localDay(d: Date): string {
  return d.toLocaleDateString("en-CA");
}

function reached(time: string, now: Date): boolean {
  return now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) >= time;
}

export function dueReminders(prefs: NotifPrefs, facts: ReminderFacts | null, now: Date, fired: ReadonlySet<string>): Reminder[] {
  const due: Reminder[] = [];
  const today = localDay(now);

  if (prefs.dailyEnabled && facts?.prepMissing && reached(prefs.dailyTime, now))
    due.push({ key: `daily-${today}`, title: "Hazırlık yapılmadı", body: "Bugünün planı yok. Hızlı hazırlık iki dakikadan kısa sürer.", url: "/daily-prep/new" });

  if (prefs.reviewEnabled && facts && facts.waiting > 0 && reached(prefs.reviewTime, now))
    due.push({ key: `review-${today}`, title: "İnceleme bekliyor", body: `${facts.waiting} kart inceleme bekliyor.`, url: "/journal/review" });

  if (prefs.weeklyEnabled && now.getDay() === prefs.weeklyDay && reached(prefs.weeklyTime, now))
    due.push({ key: `weekly-${today}`, title: "Haftalık değerlendirme", body: "Haftanı kapat ve gelecek hafta için tek bir söz ver.", url: "/weekly-review" });

  if (prefs.newsEnabled)
    for (const e of facts?.events ?? []) {
      const minutes = Math.ceil((new Date(e.at).getTime() - now.getTime()) / 60_000);
      if (minutes >= 0 && minutes <= NEWS_LEAD_MIN && new Date(e.at) > now)
        due.push({ key: `news-${e.id}`, title: "Yüksek etkili haber", body: `${e.name}, ${minutes} dakika sonra.`, url: "/calendar" });
    }

  return due.filter((r) => !fired.has(r.key));
}
