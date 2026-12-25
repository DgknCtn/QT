import { describe, expect, it } from "vitest";
import { assertId, choice, decimal, httpsLink, line, parseInput } from "./fields";

describe("input fields", () => {
  it("treats missing, null and blank alike", () => {
    for (const v of [undefined, null, "", "  "]) expect(parseInput(line("Not"), v)).toBe("");
    for (const v of [undefined, null, ""]) expect(parseInput(decimal("Fiyat"), v)).toBeNull();
  });

  it("limits length and says which field", () => {
    expect(() => parseInput(line("Not", 3), "dört")).toThrow("Not en fazla 3 karakter");
    expect(() => parseInput(line("Not"), { length: 1 })).toThrow("Not metin olmalı");
  });

  it("only accepts listed values", () => {
    const side = choice({ LONG: "LONG", SHORT: "SHORT" }, "Yön");
    expect(parseInput(side, "LONG")).toBe("LONG");
    expect(parseInput(side, undefined)).toBe("");
    expect(() => parseInput(side, "UP")).toThrow("Yön geçersiz");
  });

  it("refuses numbers that are not finite", () => {
    expect(parseInput(decimal("Fiyat"), "12.5")).toBe(12.5);
    for (const v of ["abc", Infinity]) expect(() => parseInput(decimal("Fiyat"), v)).toThrow("Fiyat geçerli bir sayı");
  });

  it("only keeps https links", () => {
    expect(parseInput(httpsLink("Bağlantı"), "https://tradingview.com/x")).toBe("https://tradingview.com/x");
    for (const v of ["http://a.com", "javascript:alert(1)", "tradingview.com"]) expect(() => parseInput(httpsLink("Bağlantı"), v)).toThrow("https://");
  });

  it("refuses an id that Prisma would read as a filter", () => {
    expect(() => assertId({ not: "" })).toThrow("Geçersiz kayıt");
    expect(() => assertId("cmabc")).not.toThrow();
  });
});
