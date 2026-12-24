import { describe, expect, it } from "vitest";
import { nextStep, type DaySnapshot } from "./next-step";

const day = (o: Partial<DaySnapshot> = {}): DaySnapshot => ({
  guardStatus: "OPEN", prep: { id: "p", decision: "GO" }, waiting: 0, ...o,
});
const title = (o: Partial<DaySnapshot>) => nextStep(day(o)).title;

describe("nextStep", () => {
  it("asks for the most urgent thing first", () => {
    const all = { prep: null, waiting: 7 };
    expect(title({ ...all, guardStatus: "STALE" })).toBe("Veri bayat, CSV yükle");
    expect(title(all)).toBe("Hazırlık yok, başla");
    expect(title({ waiting: 7 })).toBe("7 kart inceleme bekliyor");
    expect(title({})).toBe("Plan hazır: GO");
  });

  it("never suggests trading once the guard has ended the day", () => {
    expect(nextStep(day({ guardStatus: "STOPPED", prep: null }))).toEqual({ title: "Bugün bitti", detail: expect.any(String), href: null });
    expect(nextStep(day({ guardStatus: "STOPPED", waiting: 2 })).href).toBe("/journal/review");
  });

  it("does not call unknown risk data fine", () => {
    expect(title({ guardStatus: "ERROR" })).toBe("Risk verisi alınamadı");
  });

  it("sends an undecided prep back to its decision, and ends a NO-GO day", () => {
    expect(nextStep(day({ prep: { id: "p", decision: null } })).href).toBe("/daily-prep/p/edit");
    expect(title({ prep: { id: "p", decision: "NO_GO" } })).toBe("Bugün bitti");
    expect(title({ prep: { id: "p", decision: "WAIT" } })).toBe("Kararın WAIT");
  });
});
