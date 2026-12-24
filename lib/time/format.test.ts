import { describe, expect, it } from "vitest";
import { MARKET_TIME_ZONE as ET } from "./trading-day";
import { dayColumnKey, formatDay, formatEt, tradingDateColumn, weekStartColumn, zonedInputToUtc } from "./format";

describe("calendar day columns", () => {
  const column = new Date("2026-08-20T00:00:00Z");

  it("keep their day; reading them as ET would move them back", () => {
    expect(formatDay(column, "yyyy-MM-dd")).toBe("2026-08-20");
    expect(dayColumnKey(column)).toBe("2026-08-20");
    expect(formatEt(column, "yyyy-MM-dd")).toBe("2026-08-19");
  });

  it("start their week on Monday", () => {
    expect(dayColumnKey(weekStartColumn(column))).toBe("2026-08-17");
    expect(dayColumnKey(weekStartColumn(new Date("2026-08-23T00:00:00Z")))).toBe("2026-08-17");
    expect(dayColumnKey(weekStartColumn(new Date("2026-08-17T00:00:00Z")))).toBe("2026-08-17");
  });
});

it("tradingDateColumn uses the ET day of the moment", () => {
  expect(tradingDateColumn(new Date("2026-08-13T03:59:59Z")).toISOString()).toBe("2026-08-12T00:00:00.000Z");
  expect(tradingDateColumn(new Date("2026-08-13T04:00:00Z")).toISOString()).toBe("2026-08-13T00:00:00.000Z");
});

describe("zonedInputToUtc", () => {
  it("follows daylight saving time", () => {
    expect(zonedInputToUtc("2026-08-12", "08:30", ET).toISOString()).toBe("2026-08-12T12:30:00.000Z");
    expect(zonedInputToUtc("2026-12-10", "08:30", ET).toISOString()).toBe("2026-12-10T13:30:00.000Z");
  });

  it.each([["2026-08-12", "25:00"], ["2026-08-12", ""], ["12.08.2026", "08:30"]])("rejects %s %s", (d, t) => {
    expect(zonedInputToUtc(d, t, ET).getTime()).toBeNaN();
  });
});
