import { describe, it, expect } from "vitest";
import { createEmptyPrepForm, type PrepFormData } from "@/app/(app)/daily-prep/new/types";
import { evaluateGoBlockers as evaluate, decisionBlocks, type GoContext } from "./go-rules";

/** 15:30'da NO_TRADE_WINDOW etiketli bir haber. */
function nfp() {
  return {
    id: "1", eventName: "NFP", time: "15:30", currency: "USD",
    impact: "HIGH", riskTag: "NO_TRADE_WINDOW", notes: "",
  };
}

/** GO'ya izin veren, eksiksiz bir prep. */
function validGoPrep(): PrepFormData {
  const d = createEmptyPrepForm();
  d.htfBias = "LONG";
  d.htfBiasExplanation = "Haftalık Q2 discount'tan tepki";
  d.ssmt.formed = "YES";
  d.entry.entryModel = "FVG";
  d.entry.entryPrice = "21000";
  d.entry.stopPrice = "20980";
  d.entry.tp1 = "21060";
  d.entry.riskPercent = "1";
  return d;
}

const ctx = (o: Partial<GoContext> = {}): GoContext => ({ maxRiskPerTrade: 1, guardStatus: "OPEN", ...o });
const evaluateGoBlockers = (d: PrepFormData, o?: Partial<GoContext>) => evaluate(d, ctx(o));

describe("evaluateGoBlockers", () => {
  it("eksiksiz prep'te GO açık", () => {
    const e = evaluateGoBlockers(validGoPrep());
    expect(e.hardBlocks).toEqual([]);
    expect(e.canGo).toBe(true);
    expect(e.allowedDecisions).toContain("GO");
  });

  it("stop silinince GO kapanır", () => {
    const d = validGoPrep();
    d.entry.stopPrice = "";
    const e = evaluateGoBlockers(d);
    expect(e.canGo).toBe(false);
    expect(e.hardBlocks).toContain("No stop defined");
    expect(e.allowedDecisions).not.toContain("GO");
  });

  it("narrative eksikse GO kapanır", () => {
    const d = validGoPrep();
    d.htfBiasExplanation = "";
    expect(evaluateGoBlockers(d).canGo).toBe(false);
  });

  it("yönlü fikirde SSMT yoksa GO kapanır", () => {
    const d = validGoPrep();
    d.ssmt.formed = "NO";
    expect(evaluateGoBlockers(d).hardBlocks).toContain(
      "No SSMT / crack on directional idea (reversal risk)"
    );
  });

  it("long fikir premium bağlamla çelişirse GO kapanır", () => {
    const d = validGoPrep();
    d.trueOpens = {
      TYO: { price: "21000", position: "ABOVE", interpretation: "PREMIUM", notes: "" },
      TDO: { price: "20900", position: "ABOVE", interpretation: "PREMIUM", notes: "" },
    };
    expect(evaluateGoBlockers(d).canGo).toBe(false);
  });

  it("planlanan giriş saati yoksa engel korunur, sebebi söylenir", () => {
    const d = validGoPrep();
    d.newsEvents = [nfp()];
    const e = evaluateGoBlockers(d);
    expect(e.canGo).toBe(false);
    expect(e.hardBlocks.join(" ")).toMatch(/giriş saatini gir/i);
  });

  it("giriş haberin penceresi içindeyse hard NO-GO", () => {
    const d = validGoPrep();
    d.newsEvents = [nfp()];
    d.entry.plannedEntryTime = "15:45"; // 15:30'a 15 dk
    const e = evaluateGoBlockers(d);
    expect(e.canGo).toBe(false);
    expect(e.hardBlocks.join(" ")).toMatch(/15 dk mesafede/);
  });

  it("giriş pencere dışındaysa engel yok — asıl regresyon", () => {
    // Eskiden yalnizca haberin ETIKETI engel uretiyordu: aradaki mesafe ne
    // olursa olsun gun boyu GO kapaliydi.
    const d = validGoPrep();
    d.newsEvents = [nfp()];
    d.entry.plannedEntryTime = "10:00"; // 15:30'a 5.5 saat
    expect(evaluateGoBlockers(d).canGo).toBe(true);
  });

  it("pencere sınırında (tam 30 dk) hâlâ engel", () => {
    const d = validGoPrep();
    d.newsEvents = [nfp()];
    d.entry.plannedEntryTime = "16:00";
    expect(evaluateGoBlockers(d).canGo).toBe(false);
  });

  it("haberin saati bilinmiyorsa gün boyu engel gibi davranır", () => {
    const d = validGoPrep();
    d.newsEvents = [{ ...nfp(), time: "" }];
    d.entry.plannedEntryTime = "10:00";
    expect(evaluateGoBlockers(d).canGo).toBe(false);
  });

  it("giriş planı yoksa haber engeli aranmaz", () => {
    const d = validGoPrep();
    d.newsEvents = [nfp()];
    d.entry.entryModel = "NO_ENTRY";
    // NO_ENTRY'de stop/risk zorunlulugu da dusuyor.
    expect(evaluateGoBlockers(d).hardBlocks.join(" ")).not.toMatch(/NFP/);
  });

  it("GO engelliyken diğer kararlar hâlâ seçilebilir", () => {
    const d = validGoPrep();
    d.entry.stopPrice = "";
    const e = evaluateGoBlockers(d);
    expect(e.allowedDecisions).toEqual(["WAIT", "NO_GO", "REVIEW_LATER", "MISSED_SETUP"]);
  });
});

describe("plan geometry and risk", () => {
  const plan = (entry: Partial<PrepFormData["entry"]>, bias = "LONG") => {
    const d = validGoPrep();
    d.htfBias = bias;
    Object.assign(d.entry, entry);
    return d;
  };

  it("refuses the audit's example: LONG 100, stop 120, target 90, risk 50%", () => {
    const e = evaluateGoBlockers(plan({ entryPrice: "100", stopPrice: "120", tp1: "90", riskPercent: "50" }));
    expect(e.canGo).toBe(false);
    expect(e.hardBlocks.join(" ")).toMatch(/stop, girişin altında/);
    expect(e.hardBlocks.join(" ")).toMatch(/TP1, girişin üstünde/);
    expect(e.hardBlocks.join(" ")).toMatch(/%50.*%1/);
  });

  it.each([
    ["SHORT with stop below", plan({ entryPrice: "100", stopPrice: "90", tp1: "80" }, "SHORT")],
    ["SHORT with target above", plan({ entryPrice: "100", stopPrice: "110", tp1: "120" }, "SHORT")],
    ["stop at entry", plan({ entryPrice: "100", stopPrice: "100", tp1: "120" })],
    ["no entry price, even at market", plan({ entryModel: "MARKET", entryPrice: "" })],
    ["no entry model chosen and no prices", plan({ entryModel: "", entryPrice: "", stopPrice: "", riskPercent: "" })],
    ["zero risk", plan({ riskPercent: "0" })],
    ["negative risk", plan({ riskPercent: "-1" })],
    ["risk that is not a number", plan({ riskPercent: "1abc" })],
    ["stop that is not a number", plan({ stopPrice: "20abc" })],
    ["target that is not a number", plan({ tp1: "x" })],
  ])("refuses %s", (_label, d) => {
    expect(evaluateGoBlockers(d).canGo).toBe(false);
  });

  it("accepts a sound SHORT and risk exactly at the limit", () => {
    expect(evaluateGoBlockers(plan({ entryPrice: "100", stopPrice: "110", tp1: "80" }, "SHORT")).hardBlocks).toEqual([]);
    expect(evaluateGoBlockers(plan({ riskPercent: "2" }), { maxRiskPerTrade: 2 }).canGo).toBe(true);
  });

  it("only warns when the reward is smaller than the risk", () => {
    const e = evaluateGoBlockers(plan({ entryPrice: "100", stopPrice: "90", tp1: "105" }));
    expect(e.canGo).toBe(true);
    expect(e.softWarnings.join(" ")).toMatch(/0[.,]5/);
  });
});

describe("Risk Guard and GO", () => {
  it("blocks GO once the day is over, and only then", () => {
    expect(evaluateGoBlockers(validGoPrep(), { guardStatus: "STOPPED" }).canGo).toBe(false);
    for (const guardStatus of ["OPEN", "WARNING", "STALE", "ERROR", "DISABLED", null] as const)
      expect(evaluateGoBlockers(validGoPrep(), { guardStatus }).canGo).toBe(true);
  });

  it("warns when today's risk is unknown", () => {
    const extra = (guardStatus: GoContext["guardStatus"]) =>
      evaluateGoBlockers(validGoPrep(), { guardStatus }).softWarnings.length -
      evaluateGoBlockers(validGoPrep()).softWarnings.length;
    expect(extra("STALE")).toBe(1);
    expect(extra("ERROR")).toBe(1);
  });
});

describe("decisionBlocks — sunucu kapısı", () => {
  it("geçerli GO'yu kabul eder", () => {
    expect(decisionBlocks(validGoPrep(), "GO", ctx())).toEqual([]);
  });

  it("ön koşulu bozulmuş GO'yu reddeder — asıl regresyon", () => {
    // Kullanıcı GO seçtikten sonra geri dönüp stop'u sildi; state'te GO kaldı.
    const d = validGoPrep();
    d.entry.stopPrice = "";
    expect(decisionBlocks(d, "GO", ctx())).toContain("No stop defined");
    expect(decisionBlocks(d, "NO_GO", ctx())).toEqual([]);
  });

  it("bilinmeyen karar değerini reddeder", () => {
    expect(decisionBlocks(validGoPrep(), "DEFINITELY_GO", ctx())[0]).toMatch(/Geçersiz karar/);
  });
});
