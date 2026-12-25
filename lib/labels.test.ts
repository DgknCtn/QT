import { describe, expect, it } from "vitest";
import { ACCOUNT_STATUS_LABELS, labelOf, SESSION_LABELS, TAG_LABELS } from "./labels";
import { MISTAKE_TAGS, POSITIVE_TAGS } from "./journal/tags";
import { AccountStatus } from "@prisma/client";

describe("labels", () => {
  it("names every tag a trader can pick, FOMO being the same in both languages", () => {
    const missing = [...MISTAKE_TAGS, ...POSITIVE_TAGS].filter((t) => !TAG_LABELS[t]);
    expect(missing).toEqual(["FOMO"]);
  });

  it("names every account status", () => {
    expect(Object.keys(ACCOUNT_STATUS_LABELS).sort()).toEqual(Object.values(AccountStatus).sort());
  });

  it("shows an unknown code readably and nothing for nothing", () => {
    expect(labelOf(SESSION_LABELS, "NY_LUNCH")).toBe("NY LUNCH");
    expect(labelOf(SESSION_LABELS, null)).toBe("");
  });
});
