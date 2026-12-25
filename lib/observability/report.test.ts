import { afterEach, describe, expect, it, vi } from "vitest";
import { describeError, mask, reportError } from "./report";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("error reports", () => {
  it("masks amounts, notes and addresses", () => {
    const masked = mask(`Net -1,236.56 for "revenge trade, sorry" by a.b@example.com at postgresql://u:secret@host/db`);
    expect(masked).toBe("Net -# for [text] by [email] at [url]");
  });

  it("leaves out Prisma's message, which holds the query", () => {
    const e = Object.assign(new Error('Invalid create({ data: { notes: "gizli", netPnl: -512 } })'), {
      name: "PrismaClientKnownRequestError", code: "P2002", meta: { modelName: "Trade" },
    });
    const report = describeError("import", e);
    expect(report).toMatchObject({ area: "import", code: "P2002", model: "Trade" });
    expect(JSON.stringify(report)).not.toMatch(/gizli|512/);
  });

  it("logs, and stays quiet when the alert cannot be sent", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", send);
    await reportError("guard", new Error("x"));
    expect(send).not.toHaveBeenCalled();
    vi.stubEnv("ALERT_WEBHOOK_URL", "https://example.com/hook");
    await expect(reportError("guard", new Error("x"))).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(2);
  });
});
