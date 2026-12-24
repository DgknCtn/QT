import { quarterFields } from "@/lib/broker/quarter-fields";
import { coverage } from "@/lib/broker/coverage";
import Papa from "papaparse";
import { shareByQty, sortFills, summarizeCycle, walkFlatToFlat } from "@/lib/broker/cycle-engine";
import { toBaseAsset } from "@/lib/broker/symbols";
import type { ParsedTradeRow, ParseResult } from "@/lib/broker/parsed-row";

/** Binance USD-M futures'ta P&L ve bakiye bu birimde tutulur. */
const QUOTE_CURRENCY = "USDT";

// Testler tek yerden import edebilsin diye yeniden dışa veriliyor; asıl tanım
// client tarafından da kullanıldığı için ayrı dosyada.
export { guessUtcOffsetFromFilename } from "@/lib/broker/utc-offset";

/**
 * Binance Futures "Trade History" CSV'sini pozisyonlara çevirir.
 *
 * Beklenen başlıklar:
 *   Uid,Time,Symbol,Side,Price,Quantity,Amount,Fee,Realized Profit,
 *   Buyer,Maker,Trade ID,Order ID
 *
 * Tradovate parser'ından iki temel farkı var:
 *  1. Binance "Realized Profit" kolonunu veriyor, yani P&L kontrat çarpanından
 *     tahmin edilmiyor — doğrudan okunuyor.
 *  2. "Time" saat dilimi taşımıyor ("2026-08-30 22:46:50"). Offset dışarıdan
 *     verilmek zorunda; yanlış offset tüm çeyrek analizini kaydırır.
 */

type BinanceFill = {
  uid: string;
  symbol: string;
  side: "Buy" | "Sell";
  qty: number;
  price: number;
  time: Date;
  fee: number;
  feeAsset: string;
  realizedProfit: number;
  id: string;
};

/**
 * "2026-08-30 22:46:50" + offset -> doğru instant.
 *
 * new Date("2026-08-30 22:46:50") sunucunun yerel saat dilimini varsayar;
 * Vercel'de bu UTC olduğu için TR export'u 3 saat kayar ve pozisyonlar yanlış
 * çeyreğe düşer. Offset'i açıkça yazarak bunu kapatıyoruz.
 */
function parseBinanceTime(raw: string, utcOffset: number): Date | null {
  const m = (raw ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const sign = utcOffset < 0 ? "-" : "+";
  const abs = Math.abs(utcOffset);
  const hh = String(Math.floor(abs)).padStart(2, "0");
  const mm = String(Math.round((abs % 1) * 60)).padStart(2, "0");
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${sign}${hh}:${mm}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "0.00738570USDT" -> { amount: 0.0073857, asset: "USDT" } */
export function parseFeeCell(raw: string): { amount: number; asset: string } {
  const m = (raw ?? "").trim().match(/^(-?[\d.]+)\s*([A-Za-z]*)$/);
  if (!m) return { amount: 0, asset: "" };
  const amount = parseFloat(m[1]);
  return { amount: Number.isNaN(amount) ? 0 : amount, asset: m[2].toUpperCase() };
}

export function parseBinanceFuturesCsv(
  csvText: string,
  utcOffset: number
): ParseResult {
  const warnings: string[] = [];
  const parsed = Papa.parse<Record<string, string>>(csvText.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const required = ["Time", "Symbol", "Side", "Price", "Quantity"];
  const missing = required.filter((r) => !headers.includes(r));
  if (missing.length > 0) {
    warnings.push(
      `CSV kolonları tanınamadı (eksik: ${missing.join(", ")}). Binance → Orders & Trade History → Trade History → Export ile indirdiğiniz dosyayı seçin.`
    );
    return { rows: [], warnings };
  }

  if (!headers.includes("Realized Profit")) {
    warnings.push("'Realized Profit' kolonu yok — P&L hesaplanamaz, pozisyonlar sıfır kârla içe aktarılır.");
  }

  const fills: BinanceFill[] = [];
  const nonUsdtFeeAssets = new Set<string>();
  let badRows = 0;

  for (const row of parsed.data) {
    const symbol = (row["Symbol"] ?? "").trim();
    const sideRaw = (row["Side"] ?? "").trim().toUpperCase();
    const time = parseBinanceTime(row["Time"] ?? "", utcOffset);
    const price = parseFloat(row["Price"] ?? "");
    const qty = Math.abs(parseFloat(row["Quantity"] ?? ""));

    if (!symbol || !sideRaw || !time || !qty || Number.isNaN(price)) {
      badRows++;
      continue;
    }

    const { amount: fee, asset: feeAsset } = parseFeeCell(row["Fee"] ?? "");
    if (feeAsset && feeAsset !== "USDT") nonUsdtFeeAssets.add(feeAsset);

    fills.push({
      uid: (row["Uid"] ?? "").trim(),
      symbol,
      side: sideRaw.startsWith("B") ? "Buy" : "Sell",
      qty,
      price,
      time,
      fee,
      feeAsset,
      realizedProfit: parseFloat(row["Realized Profit"] ?? "0") || 0,
      id: (row["Trade ID"] ?? "").trim(),
    });
  }

  if (badRows > 0) warnings.push(`${badRows} satır okunamadı ve atlandı.`);
  if (nonUsdtFeeAssets.size > 0) {
    warnings.push(
      `Bazı fee'ler USDT dışında ödenmiş (${[...nonUsdtFeeAssets].join(", ")}). ` +
      `Kur bilgisi olmadığı için bu tutarlar net P&L'den düşülmedi; ilgili ` +
      `satırlar "eksik maliyet verisi" olarak işaretlendi.`
    );
  }
  if (fills.length === 0) {
    warnings.push("Dosyada geçerli fill satırı bulunamadı.");
    return { rows: [], warnings };
  }

  // Net pozisyon yalnızca aynı hesap + aynı sembol içinde anlamlı.
  const groups = new Map<string, BinanceFill[]>();
  for (const f of fills) {
    const gKey = `${f.uid}|${f.symbol}`;
    if (!groups.has(gKey)) groups.set(gKey, []);
    groups.get(gKey)!.push(f);
  }

  const rows: ParsedTradeRow[] = [];
  const stillOpen: string[] = [];
  const preExisting: string[] = [];
  const ambiguous: string[] = [];

  for (const groupFills of groups.values()) {
    const symbol = groupFills[0].symbol;

    // CSV her zaman bir yerden başlar. Baştaki fill'ler kâr/zarar realize
    // ediyorsa dosyadan önce açılmış bir pozisyonu kapatıyorlardır; giriş
    // fiyatı elimizde olmadığı için onu içe aktarmak uydurma veri üretir.
    const sorted = sortFills(groupFills);
    let start = 0;
    while (start < sorted.length && sorted[start].realizedProfit !== 0) start++;
    if (start > 0) preExisting.push(symbol);

    const { cycles, leftover } = walkFlatToFlat(sorted.slice(start), splitFill);

    // Net pozisyonu büyüten bir fill kâr realize edemez. Ediyorsa long ve short
    // aynı anda taşınmış (hedge modu) ya da arada fill eksiktir; dosya hangisi
    // olduğunu söylemediği için bu sembolün hiçbir sonucuna güvenilemez.
    if ([...cycles, leftover].some((c) => c.some((f) => f.side === c[0].side && f.realizedProfit !== 0))) {
      ambiguous.push(symbol);
      continue;
    }

    for (const cycle of cycles) rows.push(buildRow(cycle));
    if (leftover.length > 0) stillOpen.push(symbol);
  }

  if (ambiguous.length > 0) {
    warnings.push(
      `${[...new Set(ambiguous)].join(", ")} içe aktarılmadı: dolumlar tek bir net pozisyona uymuyor. Hedge modu (aynı anda long ve short) kullanılmış ya da dosyada eksik dolum var.`
    );
  }
  if (stillOpen.length > 0) {
    warnings.push(
      `Dosya sonunda hâlâ açık pozisyon var (${[...new Set(stillOpen)].join(", ")}) — kapandıktan sonra tekrar export edip yükleyin.`
    );
  }
  if (preExisting.length > 0) {
    warnings.push(
      `${[...new Set(preExisting)].join(", ")} için dosya başlamadan önce açılmış bir pozisyonun kapanışı var — giriş fiyatı bilinmediği için o kapanış atlandı.`
    );
  }

  rows.sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime());
  return { rows, warnings, meta: coverage(fills) };
}

/** The closing part realized all the profit; the fee is shared by size. */
function splitFill(f: BinanceFill, closingQty: number) {
  const fee = shareByQty(f.fee, f.qty, closingQty);
  return {
    closing: { ...f, qty: closingQty, fee: fee.closing },
    opening: { ...f, qty: f.qty - closingQty, fee: fee.opening, realizedProfit: 0 },
  };
}

function buildRow(cycle: BinanceFill[]): ParsedTradeRow {
  const { direction, quantity, entryPrice, exitPrice, entryTime, exitTime, durationSec } =
    summarizeCycle(cycle);

  // Binance kâr/zararı kendisi realize eder; kontrat çarpanı tahminine gerek yok.
  const grossPnl = cycle.reduce((s, f) => s + f.realizedProfit, 0);

  // Komisyonlar para birimine gore ayriliyor. Yalnizca quote currency ile
  // ayni olanlar netPnl'den dusulebilir; BNB gibi baska bir varlikta odenmis
  // bir fee'yi USDT karindan cikarmak birim olarak gecersizdir. Kur donusumu
  // olmadigi icin bu satirlar "eksik maliyet verisi" olarak isaretleniyor.
  const feesByAsset: Record<string, number> = {};
  for (const f of cycle) {
    if (!f.fee) continue;
    const asset = f.feeAsset || QUOTE_CURRENCY;
    feesByAsset[asset] = (feesByAsset[asset] ?? 0) + f.fee;
  }
  const fees = feesByAsset[QUOTE_CURRENCY] ?? 0;
  const uncountedFees = Object.fromEntries(
    Object.entries(feesByAsset).filter(([asset]) => asset !== QUOTE_CURRENCY)
  );
  const hasUncounted = Object.keys(uncountedFees).length > 0;

  // Pozisyonun açıldığı andaki QT konumu. resolveQuarter hafta sonu ayrımı
  // yapmaz — kripto 7/24 işlem gördüğü için burada istediğimiz de bu.

  // Trade ID'ler broker tarafında kalıcı; hash yerine onları kullanmak, üst üste
  // binen iki export'ta aynı pozisyonun aynı anahtarı almasını garanti eder.
  const ids = cycle.map((f) => f.id).filter(Boolean);
  const externalRef =
    ids.length > 0
      ? `binance:${cycle[0].uid}:${ids[0]}:${ids[ids.length - 1]}`
      : `binance:${cycle[0].uid}:${cycle[0].symbol}:${entryTime.toISOString()}`;

  return {
    key: externalRef,
    source: "BINANCE_FUTURES",
    account: cycle[0].uid || null,
    instrument: cycle[0].symbol,
    direction,
    quantity,
    entryPrice,
    exitPrice,
    entryTime: entryTime.toISOString(),
    exitTime: exitTime.toISOString(),
    durationSec,
    grossPnl,
    commission: null, // Binance tek bir fee kolonu verir
    fees: fees || null,
    netPnl: grossPnl - fees,
    ...(hasUncounted ? { uncountedFees } : {}),
    // Binance bu export'ta funding vermiyor; perp pozisyonlarinda net sonuc
    // her halukarda eksik maliyet iceriyor.
    costDataIncomplete: true,
    externalRef,
    needsManualPnl: false,
    fundingFee: null, // Binance funding'i bu export'ta vermiyor
    baseAsset: toBaseAsset(cycle[0].symbol),
    ...quarterFields(entryTime),
  };
}
