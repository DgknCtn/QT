import {
  Bias, Confidence, DailyCycle, ExpectedBehavior, GoNoGoStatus, LiquidityTarget, MarketGroup, MmxmStage, Po3State,
  Q1Quality, QuarterCycle, Session, Triad, WeeklyCycle,
} from "@prisma/client";
import { z } from "zod";
import type { PrepFormData } from "@/app/(app)/daily-prep/new/types";
import { choice, decimal, flag, line, parseInput, text } from "./fields";

const minutes = z.number().int().min(0).max(1440).nullish();

const trueOpen = z.object({
  price: line("Seviye fiyatı"),
  position: line("Konum"),
  interpretation: line("Yorum"),
  notes: text("Seviye notu"),
  manual: z.boolean().optional(),
});

const news = z.object({
  id: line("Haber"),
  eventName: line("Haber adı"),
  time: line("Haber saati"),
  dateTime: z.string().max(40).optional(),
  noTradeBeforeMinutes: minutes,
  noTradeAfterMinutes: minutes,
  currency: line("Para birimi"),
  impact: line("Etki"),
  riskTag: line("Risk etiketi"),
  notes: text("Haber notu"),
});

const prepSchema = z.object({
  session: choice(Session, "Seans"),
  marketGroup: choice(MarketGroup, "Market"),
  triad: choice(Triad, "Triad"),
  primaryInstrument: line("Ana enstrüman"),
  secondaryInstruments: z.array(line("Onay enstrümanı")).max(10),
  htfBias: choice(Bias, "HTF bias"),
  htfBiasConfidence: choice(Confidence, "Bias güveni"),
  htfInvalidation: text("Geçersizlik"),
  htfBiasExplanation: text("Bias açıklaması"),
  weeklyPo3State: choice(Po3State, "Haftalık PO3"),
  dailyPo3State: choice(Po3State, "Günlük PO3"),
  mmxmStage: choice(MmxmStage, "MMxM"),
  mainLiquidityTarget: choice(LiquidityTarget, "Likidite hedefi"),
  customLiqTarget: line("Özel hedef"),
  newsEvents: z.array(news).max(100, "En fazla 100 haber eklenebilir."),
  activeCycleWeekly: choice(WeeklyCycle, "Haftalık döngü"),
  activeCycleDaily: choice(DailyCycle, "Günlük seans"),
  active90mCycle: choice(QuarterCycle, "90 dk çeyrek"),
  // "Disabled" is a choice on the form that the column has no value for.
  activeMicroCycle: choice({ ...QuarterCycle, DISABLED: "DISABLED" }, "Mikro çeyrek"),
  q1Quality: choice(Q1Quality, "Q1 kalitesi"),
  expectedBehavior: choice(ExpectedBehavior, "Beklenen hareket"),
  trueOpens: z.record(z.string().max(40), trueOpen).refine((o) => Object.keys(o).length <= 20, "Çok fazla seviye."),
  currentPrice: line("Anlık fiyat"),
  dfr: z.object({
    dfrType: line("DFR türü"), dfrHigh: line("DFR High"), dfrLow: line("DFR Low"), dfrMid: line("DFR 0.5"),
    q1Quality: line("Q1 karakteri"), highLowEqualsQ1: line("DFR H/L"),
    alignsWithBias: flag, nearPriorPoi: flag, notes: text("DFR notu"),
  }),
  ssmt: z.object({
    formed: line("SSMT"), ssmtType: line("SSMT türü"), locationType: line("Konum"), locationPrice: line("Konum fiyatı"),
    timeframe: line("Zaman dilimi"), assetABehavior: line("Asset A"), assetBBehavior: line("Asset B"), assetCBehavior: line("Asset C"),
    strongAsset: line("Güçlü asset"), weakAsset: line("Zayıf asset"), alignsWithBias: line("Bias uyumu"),
    randomSmtFlag: flag, notes: text("SSMT notu"),
  }),
  confirmation: z.object({
    confirmationType: line("Onay türü"), timeframe: line("Onay zaman dilimi"), tfAlignmentValid: line("Zaman dilimi uyumu"), notes: text("Onay notu"),
  }),
  entry: z.object({
    entryModel: line("Giriş modeli"), entryPrice: line("Giriş fiyatı"), stopPrice: line("Stop fiyatı"), stopLogic: line("Stop mantığı"),
    tp1: line("TP1"), tp2: line("TP2"), tp3: line("TP3"), mainDol: line("Ana DOL"), riskPercent: line("Risk %"), riskUsd: line("Risk ($)"),
    plannedEntryTime: line("Planlanan giriş saati"),
  }),
  goNoGoStatus: choice(GoNoGoStatus, "Karar"),
  goNoGoReason: text("Gerekçe"),
  notes: text("Notlar"),
});

export type ParsedPrep = z.output<typeof prepSchema>;

export function parsePrep(input: unknown): ParsedPrep & PrepFormData {
  return { ...parseInput(prepSchema, input), autoFilled: [] };
}

/** The columns a prep is stored in, the same for a new one and an edited one. */
export function prepColumns(p: ParsedPrep) {
  return {
    session: p.session || Session.NY_AM,
    marketGroup: p.marketGroup || MarketGroup.INDICES,
    triad: p.triad || Triad.NQ_ES_YM,
    primaryInstrument: p.primaryInstrument || "NQ",
    secondaryInstruments: p.secondaryInstruments,
    htfBias: p.htfBias || Bias.WAIT,
    htfBiasConfidence: p.htfBiasConfidence || Confidence.MEDIUM,
    htfInvalidation: p.htfInvalidation || null,
    htfBiasExplanation: p.htfBiasExplanation || null,
    weeklyPo3State: p.weeklyPo3State || Po3State.UNKNOWN,
    dailyPo3State: p.dailyPo3State || Po3State.UNKNOWN,
    mmxmStage: p.mmxmStage || MmxmStage.UNKNOWN,
    mainLiquidityTarget: p.mainLiquidityTarget || null,
    customLiqTarget: p.customLiqTarget || null,
    activeCycleWeekly: p.activeCycleWeekly || null,
    activeCycleDaily: p.activeCycleDaily || null,
    active90mCycle: p.active90mCycle || null,
    activeMicroCycle: p.activeMicroCycle === "DISABLED" ? null : p.activeMicroCycle || null,
    q1Quality: p.q1Quality || null,
    expectedBehavior: p.expectedBehavior || null,
    trueOpenSummary: p.trueOpens,
    dfrSummary: p.dfr,
    ssmtSummary: p.ssmt,
    confirmationSummary: p.confirmation,
    newsSummary: { events: p.newsEvents },
    entrySummary: p.entry,
    // A half-typed price is no reason to refuse the whole prep.
    currentPrice: decimal("Anlık fiyat").safeParse(p.currentPrice).data ?? null,
    goNoGoStatus: p.goNoGoStatus || null,
    goNoGoReason: p.goNoGoReason || null,
    isDraft: !p.goNoGoStatus,
    notes: p.notes || null,
  };
}
