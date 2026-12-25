import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/dashboard", "/daily-prep", "/daily-prep/new", "/journal", "/journal/new", "/journal/review", "/trade-log?source=BINANCE_FUTURES", "/trade-log",
  "/calendar", "/analytics", "/analytics/positions?session=ASIA&quarter=Q1", "/weekly-review", "/accounts", "/accounts/new",
  "/risk-calculator", "/katmanlar", "/settings", "/privacy",
  "/mentorship", "/mentorship/admin/mentees", "/mentorship/admin/mentees/e2e-student", "/mentorship/admin/courses", "/mentorship/admin/courses/e2e-course", "/mentorship/admin/courses/e2e-course/lessons/e2e-lesson", "/mentorship/admin/resources", "/mentorship/courses/e2e-course", "/mentorship/courses/e2e-course/lessons/e2e-lesson", "/mentorship/resources",
];

for (const theme of ["dark", "light"]) {
  for (const path of PAGES) {
    test(`${theme} ${path}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("qt-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("main > *").first()).toBeVisible();
      await page.waitForTimeout(400);
      // Embedded third-party widgets are not ours to fix.
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).exclude("iframe").analyze();
      expect(violations.flatMap((v) => v.nodes.slice(0, 8).map((n) => `${v.id}: ${n.target.join(" ")} | ${n.any[0]?.message ?? n.failureSummary ?? ""}`.slice(0, 260)))).toEqual([]);
    });
  }
}
