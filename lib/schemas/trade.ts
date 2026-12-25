import {
  Direction, EntryModel, GoStatusAtEntry, MarketGroup, PlanFollowed, ScreenshotType, Session, SetupType, TradeResult, Triad,
} from "@prisma/client";
import { z } from "zod";
import { choice, decimal, line, parseInput, text, withDefault } from "./fields";
import { parseNumberInput, stopSideError } from "@/lib/risk/plan-geometry";

/** Validates the risk-critical numeric integrity of a trade form.
 * Only enforces rules when the relevant fields are present — empty optional
 * fields are allowed (e.g. NO_TRADE / MISSED rows, or partial drafts). */

// `.optional()` matters: without it a *missing* key fails with zod's internal
// "expected nonoptional, received undefined" message, which contradicts the
// contract above and would surface to the user verbatim.
const num = z
  .unknown()
  .optional()
  .transform(parseNumberInput)
  .refine((n) => !Number.isNaN(n), "Geçersiz sayı");

const tradeIntegritySchema = z
  .object({
    direction: z.string().optional(),
    entryPrice: num,
    stopPrice: num,
    tp1: num,
    riskPercent: num,
  })
  .superRefine((d, ctx) => {
    if (d.entryPrice !== null && d.entryPrice <= 0)
      ctx.addIssue({ code: "custom", message: "Giriş fiyatı pozitif olmalı", path: ["entryPrice"] });
    if (d.stopPrice !== null && d.stopPrice <= 0)
      ctx.addIssue({ code: "custom", message: "Stop fiyatı pozitif olmalı", path: ["stopPrice"] });
    if (d.riskPercent !== null && d.riskPercent < 0)
      ctx.addIssue({ code: "custom", message: "Risk % negatif olamaz", path: ["riskPercent"] });
    if (d.riskPercent !== null && d.riskPercent > 100)
      ctx.addIssue({ code: "custom", message: "Risk % 100'den büyük olamaz", path: ["riskPercent"] });

    // Direction-based stop integrity (only when both prices present)
    if (d.entryPrice !== null && d.stopPrice !== null && d.entryPrice !== d.stopPrice) {
      if (d.direction === "LONG" || d.direction === "SHORT") {
        const message = stopSideError(d.direction, d.entryPrice, d.stopPrice);
        if (message) ctx.addIssue({ code: "custom", message, path: ["stopPrice"] });
      }
    }
  });

const tradeFields = z.object({
  date: withDefault("", z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Tarih geçersiz.")).transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), "Tarih geçersiz."),
  instrument: line("Enstrüman"),
  marketGroup: choice(MarketGroup, "Market"),
  triad: choice(Triad, "Triad"),
  session: choice(Session, "Seans"),
  direction: choice(Direction, "Yön"),
  setupType: choice(SetupType, "Setup türü"),
  entryModel: choice(EntryModel, "Giriş modeli"),
  entryPrice: decimal("Giriş"), stopPrice: decimal("Stop"), tp1: decimal("TP1"), tp2: decimal("TP2"), tp3: decimal("TP3"),
  riskPercent: decimal("Risk %"), rResult: decimal("R sonucu"), pnlPoints: decimal("P&L (puan)"), pnlCurrency: decimal("P&L ($)"),
  result: choice(TradeResult, "Sonuç"),
  planFollowed: choice(PlanFollowed, "Plana uyum"),
  goStatusAtEntry: choice(GoStatusAtEntry, "GO durumu"),
  notes: text("Notlar"),
  dailyPrepId: line("Bağlı hazırlık", 64),
  mistakeTags: withDefault([], z.array(line("Etiket", 60)).max(50)),
  positiveTags: withDefault([], z.array(line("Etiket", 60)).max(50)),
});

const screenshotList = z.array(z.object({ url: z.string().max(2000), type: z.enum(ScreenshotType, "Görsel türü geçersiz.") })).max(20, "En fazla 20 görsel eklenebilir.");

/** Everything a trade form may write, checked. Throws `FormValidationError` with a readable message. */
export function parseTrade(form: unknown, screenshots: unknown) {
  parseInput(tradeIntegritySchema, form);
  const { dailyPrepId, mistakeTags, positiveTags, ...f } = parseInput(tradeFields, form);
  return {
    dailyPrepId: dailyPrepId || null,
    mistakeTags,
    positiveTags,
    screenshots: parseInput(screenshotList, screenshots),
    columns: {
      ...f,
      instrument: f.instrument || "UNKNOWN",
      marketGroup: f.marketGroup || MarketGroup.INDICES,
      triad: f.triad || Triad.NQ_ES_YM,
      session: f.session || Session.NY_AM,
      direction: f.direction || Direction.LONG,
      setupType: f.setupType || SetupType.CUSTOM,
      entryModel: f.entryModel || EntryModel.NO_ENTRY,
      result: f.result || TradeResult.NO_TRADE,
      planFollowed: f.planFollowed || null,
      goStatusAtEntry: f.goStatusAtEntry || null,
      notes: f.notes || null,
    },
  };
}
