import { expect, test } from "@playwright/test";

const PAGES = [
  "/dashboard", "/journal", "/journal/new", "/journal/review", "/trade-log", "/analytics", "/daily-prep", "/daily-prep/new",
  "/weekly-review", "/accounts", "/calendar", "/levels", "/risk-calculator", "/katmanlar", "/settings", "/privacy",
];

/** A mismatch between server and browser markup shows nothing on screen, only an error. */
for (const path of PAGES) {
  test(`${path} raises no script error`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path, { waitUntil: "load" });
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });
}
