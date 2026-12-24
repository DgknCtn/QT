import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("./daily-prep/new/actions", () => ({ saveDailyPrep: vi.fn(), updateDailyPrep: vi.fn() }));

import { PrepWizard } from "./daily-prep/new/prep-wizard";

it("lets an unfinished prep be saved as a draft", () => {
  const html = renderToStaticMarkup(
    createElement(PrepWizard, { userId: "u", goContext: { maxRiskPerTrade: 1, guardStatus: "OPEN" } })
  );
  const button = html.match(/<button[^>]*>(?=Save as Draft)/)?.[0];
  expect(button).toBeDefined();
  expect(button).not.toContain('disabled=""');
});
