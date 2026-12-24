/**
 * GO/NO-GO karar kuralları — tek kaynak.
 *
 * Bu kurallar yalnızca istemci bileşeninde yaşıyordu ve kaydetme action'ı
 * gönderilen `goNoGoStatus`'u olduğu gibi kabul ediyordu. İki sonucu vardı:
 *
 * 1. Normal kullanımda: kullanıcı GO seçtikten sonra geri dönüp stop'u veya
 *    narrative'i silerse, GO seçimi state'te kalıyordu. Kaydet butonu yalnızca
 *    kararın *dolu* olup olmadığına baktığı için geçersiz bir GO kaydediliyordu.
 * 2. Kötü niyetli kullanımda: `"use server"` action'ı doğrudan çağrılabilir.
 *
 * Kurallar burada; hem `step10-gonogo.tsx` hem kaydetme action'ı aynı
 * fonksiyonu çalıştırır. İstemci butonu kilitler, sunucu kaydı reddeder.
 */

import { MARKET_TIME_ZONE, tradingDayKey } from "@/lib/time/trading-day";
import { zonedInputToUtc } from "@/lib/time/format";
import type { GuardStatus } from "@/lib/risk/guard";
import {
  impliedDirection, parseNumberInput, rewardToRisk, stopSideError, targetSideError,
} from "@/lib/risk/plan-geometry";
import type { NewsEvent, PrepFormData } from "@/app/(app)/daily-prep/new/types";

/** Kaydetmeye izin verilen kararlar. */
export const PREP_DECISIONS = ["GO", "WAIT", "NO_GO", "REVIEW_LATER", "MISSED_SETUP"] as const;
export type PrepDecision = (typeof PREP_DECISIONS)[number];

export function isPrepDecision(v: unknown): v is PrepDecision {
  return typeof v === "string" && (PREP_DECISIONS as readonly string[]).includes(v);
}

/** Fiyat premium/discount bağlamı HTF fikriyle çelişiyor mu. */
function premiumDiscountConflict(data: PrepFormData): string | null {
  const entries = Object.values(data.trueOpens ?? {}).filter(
    (t) => t.price && t.price.trim() !== "" && (t.position === "ABOVE" || t.position === "BELOW")
  );
  if (entries.length === 0) return null;
  const allAbove = entries.every((t) => t.position === "ABOVE"); // fiyat tüm TO'ların üstünde → premium
  const allBelow = entries.every((t) => t.position === "BELOW"); // fiyat tüm TO'ların altında → discount
  if (data.htfBias === "LONG" && allAbove)
    return "Long fikri premium bağlamla çelişiyor (fiyat tüm True Open'ların üstünde). Açıkla ya da NO-GO.";
  if (data.htfBias === "SHORT" && allBelow)
    return "Short fikri discount bağlamla çelişiyor (fiyat tüm True Open'ların altında). Açıkla ya da NO-GO.";
  return null;
}

/** Haberin kendi penceresi tanımlı değilse öncesi ve sonrası için kullanılan süre, dakika. */
export const NO_TRADE_WINDOW_MIN = 30;

/** "14:30" → gün başından itibaren dakika. Biçim tutmuyorsa null. */
function minutesOfDay(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Girişin haberden kaç dakika sonra olduğu (önceyse negatif), bilinmiyorsa null.
 *
 * Takvimden gelen haberin gerçek anı var; giriş saati o anın ET gününde
 * yorumlanıp iki an karşılaştırılır. Elle yazılan haberde yalnızca ET saati var.
 */
function minutesAfterEvent(ev: NewsEvent, entryTime: string, entryMin: number): number | null {
  if (ev.dateTime) {
    const at = new Date(ev.dateTime);
    const entryAt = zonedInputToUtc(tradingDayKey(at), entryTime.trim(), MARKET_TIME_ZONE);
    return Math.round((entryAt.getTime() - at.getTime()) / 60_000);
  }
  const evMin = minutesOfDay(ev.time ?? "");
  return evMin === null ? null : entryMin - evMin;
}

/**
 * Haber no-trade penceresi — gerçek bir zaman penceresi olarak.
 *
 * Eskiden yalnızca haberin **etiketi** engel üretiyordu: gün içinde bir
 * NO_TRADE_WINDOW haberi varsa, girişin o habere saatlerce uzak olması bile
 * fark etmiyordu. Kural "haberin etrafında işlem yapma"ydı, "o haberin olduğu
 * gün hiç işlem yapma" değil.
 *
 * Planlanan giriş saati girilmemişse engel korunur: pencere içinde olmadığını
 * bilmiyorsak, güvenli varsayım işlem yapmamaktır — ama sebep açıkça söylenir
 * ki kullanıcı saati girerek engeli kaldırabilsin.
 */
function noTradeWindowBlock(data: PrepFormData): string | null {
  if (!plansEntry(data)) return null;

  const blockers = (data.newsEvents ?? []).filter((e) => e.riskTag === "NO_TRADE_WINDOW");
  if (blockers.length === 0) return null;

  const entryMin = minutesOfDay(data.entry.plannedEntryTime ?? "");
  if (entryMin === null) {
    return `No-trade penceresi olan haber var (${blockers[0].eventName}). Planlanan giriş saatini gir ki mesafe hesaplanabilsin.`;
  }

  for (const ev of blockers) {
    const offset = minutesAfterEvent(ev, data.entry.plannedEntryTime, entryMin);
    // Saatsiz haberde mesafe olculemez; gun boyu engel gibi davranir.
    if (offset === null) {
      return `${ev.eventName} için saat bilinmiyor, pencere hesaplanamıyor. Bu hard NO-GO.`;
    }
    const before = ev.noTradeBeforeMinutes ?? NO_TRADE_WINDOW_MIN;
    const after = ev.noTradeAfterMinutes ?? NO_TRADE_WINDOW_MIN;
    if (offset >= -before && offset <= after) {
      return `Giriş, ${ev.eventName} haberine ${Math.abs(offset)} dk mesafede (pencere: ${before} dk önce, ${after} dk sonra). Bu hard NO-GO.`;
    }
  }
  return null;
}

/** Kararın bağlı olduğu, formda olmayan bilgiler. Sunucuda okunur, istemciden alınmaz. */
export type GoContext = {
  /** Kullanıcının işlem başına azami riski, yüzde. */
  maxRiskPerTrade: number;
  /** Bugünkü Risk Guard; bu prep için geçerli değilse null. */
  guardStatus: GuardStatus | null;
};

/** Model seçilmemiş olması da giriş planı sayılır: GO, NO_ENTRY demedikçe giriş demektir. */
function plansEntry(data: PrepFormData): boolean {
  return data.entry.entryModel !== "NO_ENTRY";
}

/** Giriş planının kendi içindeki hataları: eksik ya da ters fiyat, geçersiz ya da fazla risk. */
function planBlocks(data: PrepFormData, ctx: GoContext): string[] {
  const blocks: string[] = [];
  const entry = parseNumberInput(data.entry.entryPrice);
  const stop = parseNumberInput(data.entry.stopPrice);
  const tp1 = parseNumberInput(data.entry.tp1);
  const risk = parseNumberInput(data.entry.riskPercent);
  const usable = (n: number | null): n is number => n !== null && n > 0;

  if (entry === null) blocks.push("Giriş fiyatı yok (MARKET girişte planladığın fiyatı yaz)");
  else if (!usable(entry)) blocks.push("Giriş fiyatı geçersiz");
  if (stop === null) blocks.push("No stop defined");
  else if (!usable(stop)) blocks.push("Stop fiyatı geçersiz");
  if (tp1 !== null && !usable(tp1)) blocks.push("TP1 fiyatı geçersiz");

  if (usable(entry) && usable(stop)) {
    const direction = impliedDirection(data.htfBias, entry, stop);
    const stopError = stopSideError(direction, entry, stop);
    const targetError = usable(tp1) ? targetSideError(direction, entry, tp1) : null;
    if (stopError) blocks.push(stopError);
    if (targetError) blocks.push(targetError);
  }

  if (risk === null) blocks.push("No risk % defined");
  else if (!usable(risk)) blocks.push("Risk % sıfırdan büyük bir sayı olmalı");
  else if (risk > ctx.maxRiskPerTrade)
    blocks.push(`Risk %${risk}, ayarlarındaki işlem başına %${ctx.maxRiskPerTrade} sınırını aşıyor`);
  return blocks;
}

/** GO'yu imkânsız kılan koşullar. Boş dizi = GO seçilebilir. */
export function checkHardBlocks(data: PrepFormData, ctx: GoContext): string[] {
  const blocks: string[] = [];
  if (!data.htfBias || !data.htfBiasExplanation) blocks.push("HTF narrative incomplete");
  if (plansEntry(data)) blocks.push(...planBlocks(data, ctx));
  if (ctx.guardStatus === "STOPPED") blocks.push("Risk Guard: bugün bitti. Günlük risk kuralın aşıldı, yeni işlem yok.");
  if (data.ssmt.formed === "NO" && data.htfBias !== "WAIT" && data.htfBias !== "NEUTRAL")
    blocks.push("No SSMT / crack on directional idea (reversal risk)");
  const pd = premiumDiscountConflict(data);
  if (pd) blocks.push(pd);
  const ntw = noTradeWindowBlock(data);
  if (ntw) blocks.push(ntw);
  return blocks;
}

/** Planın TP1'e kazanç/risk oranı; fiyat eksikse null, plan tersse "invalid". */
export function planRewardToRisk(data: PrepFormData): number | "invalid" | null {
  const [entry, stop, tp1] = [data.entry.entryPrice, data.entry.stopPrice, data.entry.tp1].map(parseNumberInput);
  if (entry === null || stop === null || tp1 === null) return null;
  if (![entry, stop, tp1].every((n) => n > 0)) return "invalid";
  return rewardToRisk(impliedDirection(data.htfBias, entry, stop), entry, stop, tp1) ?? "invalid";
}

/** GO'yu engellemeyen, ama kullanıcıya gösterilmesi gereken eksikler. */
export function checkSoftWarnings(data: PrepFormData, ctx: GoContext): string[] {
  const warnings: string[] = [];
  if (ctx.guardStatus === "STALE") warnings.push("Risk verisi bugünü kapsamıyor: bugünkü riskin bilinmiyor, CSV yükle");
  if (ctx.guardStatus === "ERROR") warnings.push("Risk verisi alınamadı: bugünkü riskin bilinmiyor");
  const rr = plansEntry(data) ? planRewardToRisk(data) : null;
  if (typeof rr === "number" && rr < 1) warnings.push(`TP1'e kazanç/risk oranı 1'in altında (${rr.toFixed(2)})`);
  if (!data.confirmation.confirmationType) warnings.push("No confirmation type selected");
  if (data.dfr.dfrType && !data.dfr.dfrHigh) warnings.push("DFR type set but no levels entered");
  if (!data.active90mCycle) warnings.push("90m quarter not selected");
  if (data.ssmt.formed === "YES") {
    const behaviors = [data.ssmt.assetABehavior, data.ssmt.assetBBehavior, data.ssmt.assetCBehavior];
    if (behaviors.some((b) => !b || b.trim() === "")) {
      warnings.push("Triad korelasyonu eksik (üç asset davranışı işaretlenmemiş)");
    }
  }
  const highRisk = (data.newsEvents ?? []).find((e) => e.riskTag === "HIGH_RISK" || e.impact === "HIGH");
  if (highRisk) warnings.push(`Yüksek etkili haber var (${highRisk.eventName}) — zamanlamayı gözden geçir`);
  return warnings;
}

export type GoEvaluation = {
  hardBlocks: string[];
  softWarnings: string[];
  /** GO seçilebilir mi. */
  canGo: boolean;
  /** Bu prep verisiyle kaydedilmesine izin verilen kararlar. */
  allowedDecisions: PrepDecision[];
};

export function evaluateGoBlockers(data: PrepFormData, ctx: GoContext): GoEvaluation {
  const hardBlocks = checkHardBlocks(data, ctx);
  const canGo = hardBlocks.length === 0;
  return {
    hardBlocks,
    softWarnings: checkSoftWarnings(data, ctx),
    canGo,
    allowedDecisions: canGo
      ? [...PREP_DECISIONS]
      : PREP_DECISIONS.filter((d) => d !== "GO"),
  };
}

/**
 * Sunucunun kaydetmeden hemen önce çalıştırdığı kapı: kaydı engelleyen sebepler.
 *
 * Ön koşulları bozulmuş bir GO sessizce NO-GO'ya çevrilmez — kullanıcının
 * kararını arkasından değiştirmek, ürünün güvenilirliğini bozar. Bunun yerine
 * kayıt reddedilir ve sebep söylenir. Sebepler döndürülür, fırlatılmaz: üretimde
 * Next, server action hata metinlerini istemciden gizliyor.
 */
export function decisionBlocks(data: PrepFormData, decision: string, ctx: GoContext): string[] {
  if (!isPrepDecision(decision)) return [`Geçersiz karar değeri: ${decision}`];
  const { allowedDecisions, hardBlocks } = evaluateGoBlockers(data, ctx);
  return allowedDecisions.includes(decision) ? [] : hardBlocks;
}
