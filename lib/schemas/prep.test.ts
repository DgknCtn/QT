import { describe, expect, it } from "vitest";
import { createEmptyPrepForm } from "@/app/(app)/daily-prep/new/types";
import { parsePrep, prepColumns } from "./prep";

describe("a prep on its way to the database", () => {
  it("accepts the empty form as a draft with defaults", () => {
    expect(prepColumns(parsePrep(createEmptyPrepForm()))).toMatchObject({ session: "NY_AM", htfBias: "WAIT", primaryInstrument: "NQ", goNoGoStatus: null, isDraft: true });
  });

  it("stores the form's Disabled micro quarter as nothing", () => {
    const form = { ...createEmptyPrepForm(), activeMicroCycle: "DISABLED", currentPrice: "23150.25" };
    expect(prepColumns(parsePrep(form))).toMatchObject({ activeMicroCycle: null, currentPrice: 23150.25 });
  });

  it("refuses values the columns do not have and drops keys the form does not have", () => {
    expect(() => parsePrep({ ...createEmptyPrepForm(), htfBias: "UP" })).toThrow("HTF bias geçersiz");
    expect(parsePrep({ ...createEmptyPrepForm(), userId: "someone-else" })).not.toHaveProperty("userId");
  });

  it("limits how much one prep can hold", () => {
    expect(() => parsePrep({ ...createEmptyPrepForm(), notes: "x".repeat(10_001) })).toThrow("Notlar en fazla");
  });
});
