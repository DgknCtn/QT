import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { APP_PORT, DB_URL, USER } from "./env.mjs";

const DAY = 86_400_000;

/** One trader with a little of everything, so no page is tested empty. */
export default async function seed() {
  const prisma = new PrismaClient({ datasourceUrl: DB_URL });
  const now = Date.now();
  const today = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }) + "T00:00:00Z");
  await prisma.user.deleteMany({ where: { id: USER.id } });
  await prisma.user.create({ data: { ...USER, name: "E2E", role: "ADMIN", dailyLossLimitUsd: 100, maxConsecutiveLosses: 3 } });
  const prep = await prisma.dailyPrep.create({
    data: { id: "e2e-prep", userId: USER.id, date: today, session: "NY_AM", marketGroup: "INDICES", triad: "NQ_ES_YM", primaryInstrument: "NQ", htfBias: "LONG", htfBiasExplanation: "Örnek", goNoGoStatus: "WAIT" },
  });
  const trade = await prisma.trade.create({
    data: { userId: USER.id, dailyPrepId: prep.id, date: today, instrument: "NQ", marketGroup: "INDICES", triad: "NQ_ES_YM", session: "NY_AM", direction: "LONG", setupType: "REVERSAL", entryModel: "MARKET", result: "WIN", entryPrice: 23150.25, stopPrice: 23100, pnlCurrency: 1250.5, rResult: 1.5 },
  });
  await prisma.brokerTrade.createMany({
    data: Array.from({ length: 24 }, (_, i) => {
      const futures = i % 3 === 0;
      const entry = new Date(now - (i + 2) * 0.4 * DAY);
      return {
        userId: USER.id, source: futures ? "TRADOVATE" : i % 3 === 1 ? "BINANCE_FUTURES" : "OKX", account: "E2E",
        instrument: futures ? "NQ" : "1000PEPEUSDT", baseAsset: futures ? "NQ" : "1000PEPE", direction: i % 2 ? "LONG" : "SHORT",
        quantity: futures ? 2 : 1234567.8, entryPrice: futures ? 23150.25 : 0.0123456, exitPrice: futures ? 23160.5 : 0.0123999,
        entryTime: entry, exitTime: new Date(entry.getTime() + 1_800_000), grossPnl: i % 4 ? 45.5 : -1234.56, fees: 2, netPnl: i % 4 ? 43.5 : -1236.56,
        session: (["ASIA", "LONDON", "NY_AM", "NY_PM"] as const)[i % 4], quarter90: (["Q1", "Q2", "Q3", "Q4"] as const)[i % 3],
        externalRef: `e2e-${i}`, tradeId: i === 23 ? trade.id : null,
      };
    }),
  });
  await prisma.fundedAccount.create({
    data: { userId: USER.id, firmName: "Örnek Firma", startingBalance: 50_000, currentEquity: 50_900, profitTarget: 3_000, maxDailyLoss: 1_000, maxTotalLoss: 2_000, startDate: today, equityLogs: { create: { equity: 50_900, pnlToday: 900 } } },
  });
  await prisma.economicEvent.create({
    data: { userId: USER.id, eventName: "Core PCE Price Index m/m", currency: "USD", impact: "HIGH", dateTime: new Date(now + 600_000) },
  });
  await prisma.user.deleteMany({ where: { id: "e2e-student" } });
  await prisma.course.deleteMany({ where: { id: "e2e-course" } });
  await prisma.course.create({
    data: {
      id: "e2e-course", title: "Quarterly Theory'ye giriş", description: "Çeyrekler, True Open ve SSMT ile bir günü okumak.", isPublished: true,
      chapters: { create: [
        { title: "Temeller", order: 1, lessons: { create: [
          { id: "e2e-lesson", title: "Bir günün dört çeyreği", order: 1, isPublished: true, content: "## Özet\n\n- Q1 birikim\n- Q2 manipülasyon" },
          { title: "True Open nedir, nerede çizilir", order: 2, isPublished: true },
        ] } },
        { title: "Uygulama", order: 2, lessons: { create: [{ title: "Örnek bir NY AM seansı", order: 1 }] } },
      ] },
    },
  });
  await prisma.user.create({
    data: {
      id: "e2e-student", email: "ogrenci@example.com", name: "Örnek Öğrenci",
      menteeProfile: { create: { status: "ACTIVE", approvedAt: new Date(now), progress: { create: { lessonId: "e2e-lesson" } } } },
      mentorNotes: { create: { content: "Girişi beklemeyi iyi öğrendin. Bu hafta yalnızca A+ setup'lara bak." } },
    },
  });
  await prisma.resource.deleteMany({ where: { id: "e2e-resource" } });
  await prisma.resource.create({ data: { id: "e2e-resource", title: "İşlem öncesi kontrol listesi", type: "DOCUMENT", url: "https://example.com/liste", category: "Risk" } });
  await prisma.$disconnect();

  // The app reads the session from this cookie; the local auth server accepts any token.
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const expires_at = Math.floor(now / 1000) + 86_400;
  const session = {
    access_token: `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: USER.id, exp: expires_at })}.e2e`,
    refresh_token: "e2e", token_type: "bearer", expires_in: 86_400, expires_at, user: USER,
  };
  writeFileSync("e2e/results-session.json", JSON.stringify({
    cookies: [{ name: "sb-127-auth-token", value: `base64-${part(session)}`, domain: "127.0.0.1", path: "/", expires: expires_at, httpOnly: false, secure: false, sameSite: "Lax" }],
    origins: [{ origin: `http://127.0.0.1:${APP_PORT}`, localStorage: [] }],
  }));
}
