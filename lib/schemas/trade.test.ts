import { describe, it, expect } from "vitest";
import { parseTrade } from "./trade";

const check = (form: Record<string, unknown>) => parseTrade({ date: "2026-08-10", ...form }, []);

describe("parseTrade", () => {
  it("accepts a well-formed LONG trade", () => {
    expect(() =>
      check({ direction: "LONG", entryPrice: "20100", stopPrice: "20050", riskPercent: "1" })
    ).not.toThrow();
  });

  it("accepts a well-formed SHORT trade", () => {
    expect(() =>
      check({ direction: "SHORT", entryPrice: "20100", stopPrice: "20150", riskPercent: "1" })
    ).not.toThrow();
  });

  it("allows empty optional fields (NO_TRADE / draft rows)", () => {
    expect(() => check({})).not.toThrow();
    expect(() =>
      check({ direction: "LONG", entryPrice: "", stopPrice: "", riskPercent: "" })
    ).not.toThrow();
  });

  describe("stop placement", () => {
    it("rejects a LONG whose stop sits above entry", () => {
      expect(() =>
        check({ direction: "LONG", entryPrice: "20100", stopPrice: "20150" })
      ).toThrow(/LONG/);
    });

    it("rejects a SHORT whose stop sits below entry", () => {
      expect(() =>
        check({ direction: "SHORT", entryPrice: "20100", stopPrice: "20050" })
      ).toThrow(/SHORT/);
    });

    it("skips the direction check when stop equals entry (breakeven)", () => {
      expect(() =>
        check({ direction: "LONG", entryPrice: "20100", stopPrice: "20100" })
      ).not.toThrow();
    });

    it("ignores stop placement when direction is unknown", () => {
      expect(() => check({ entryPrice: "20100", stopPrice: "20150" })).not.toThrow();
    });
  });

  describe("positive-price rules", () => {
    it("rejects a non-positive entry price", () => {
      expect(() => check({ entryPrice: "0" })).toThrow();
      expect(() => check({ entryPrice: "-5" })).toThrow();
    });

    it("rejects a non-positive stop price", () => {
      expect(() => check({ stopPrice: "0" })).toThrow();
    });
  });

  describe("risk percent bounds", () => {
    it("rejects negative risk", () => {
      expect(() => check({ riskPercent: "-1" })).toThrow();
    });

    it("rejects risk above 100", () => {
      expect(() => check({ riskPercent: "101" })).toThrow();
    });

    it("accepts the 0 and 100 boundaries", () => {
      expect(() => check({ riskPercent: "0" })).not.toThrow();
      expect(() => check({ riskPercent: "100" })).not.toThrow();
    });
  });

  it("accepts numbers as well as form strings", () => {
    expect(() =>
      check({ direction: "LONG", entryPrice: 20100, stopPrice: 20050 })
    ).not.toThrow();
  });
});

describe("sayısal doğrulama sıkılığı", () => {
  it("tamamen sayısal olmayan girdiyi reddeder", () => {
    // Eskiden parseFloat("abc") -> NaN -> null'a düşüyor ve "alan boş"
    // sayılıyordu: risk-kritik bir stop fiyatı sessizce kayboluyordu.
    expect(() => check({ entryPrice: "abc" })).toThrow(/Geçersiz sayı/);
  });

  it("sayıyla başlayan çöp girdiyi reddeder", () => {
    // parseFloat("100abc") 100 döndürüyordu — kullanıcının yazdığından
    // farklı bir değeri sessizce kaydetmek en kötü sonuç.
    expect(() => check({ entryPrice: "100abc" })).toThrow(/Geçersiz sayı/);
  });

  it("boş opsiyonel alan hâlâ geçerli", () => {
    expect(() => check({ entryPrice: "", stopPrice: undefined })).not.toThrow();
    expect(() => check({})).not.toThrow();
  });

  it("geçerli sayı biçimlerini kabul eder", () => {
    expect(() => check({ entryPrice: "20100.25" })).not.toThrow();
    expect(() => check({ entryPrice: ".5" })).not.toThrow();
    expect(() => check({ entryPrice: 20100 })).not.toThrow();
  });
});

describe("what a trade form may write", () => {
  it("fills in what an unfinished form leaves blank", () => {
    expect(check({ entryPrice: "20100", planFollowed: "", notes: undefined }).columns).toMatchObject({
      instrument: "UNKNOWN", session: "NY_AM", result: "NO_TRADE", entryPrice: 20100, planFollowed: null, notes: null,
      date: new Date("2026-08-10"),
    });
  });

  it.each([
    [{ session: "MOON" }, "Seans geçersiz"],
    [{ result: "BIG_WIN" }, "Sonuç geçersiz"],
    [{ date: "yesterday" }, "Tarih geçersiz"],
    [{ notes: "x".repeat(10_001) }, "Notlar en fazla"],
    [{ pnlCurrency: "lots" }, "P&L ($) geçerli bir sayı"],
  ])("refuses %o", (form, message) => {
    expect(() => check(form)).toThrow(message);
  });

  it("refuses a screenshot of an unknown kind", () => {
    expect(() => parseTrade({ date: "2026-08-10" }, [{ url: "u/1.png", type: "SELFIE" }])).toThrow("Görsel türü");
  });
});
