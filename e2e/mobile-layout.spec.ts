import { expect, test } from "@playwright/test";

const PAGES = [
  "/dashboard", "/daily-prep", "/daily-prep/new", "/journal", "/journal/new", "/journal/review", "/trade-log?source=BINANCE_FUTURES", "/okx-log",
  "/trade-log", "/calendar", "/analytics", "/analytics/positions?session=ASIA&quarter=Q1", "/weekly-review", "/accounts",
  "/accounts/new", "/risk-calculator", "/katmanlar", "/settings",
  "/mentorship", "/mentorship/admin/mentees", "/mentorship/admin/mentees/e2e-student", "/mentorship/admin/courses", "/mentorship/admin/courses/e2e-course", "/mentorship/admin/courses/e2e-course/lessons/e2e-lesson", "/mentorship/admin/resources", "/mentorship/courses/e2e-course", "/mentorship/courses/e2e-course/lessons/e2e-lesson", "/mentorship/resources",
];

for (const [width, height] of [[390, 844], [360, 800]]) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    for (const path of PAGES) {
      test(path, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator("main > *").first()).toBeVisible();
        await page.waitForTimeout(300);
        await page.screenshot({ path: `e2e/results/${width}${path.replace(/\W+/g, "-")}.png`, fullPage: false });

        const problems = await page.evaluate(() => {
          const main = document.querySelector("main")!;
          const visible = (el: Element) => el.checkVisibility() && el.getBoundingClientRect().width > 0;
          const name = (el: Element) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("name") || el.getAttribute("aria-label") || "").trim().slice(0, 30)}"`;
          const found: string[] = [];
          if (main.scrollWidth > main.clientWidth) {
            const wide = [...main.querySelectorAll("*")].filter((el) => visible(el) && !el.closest(".overflow-x-auto") && el.getBoundingClientRect().right > innerWidth + 1);
            found.push(`scrolls sideways by ${main.scrollWidth - main.clientWidth}: ${wide.slice(0, 4).map(name).join(", ")}`);
          }
          for (const el of main.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]), select, textarea")) {
            if (visible(el) && parseFloat(getComputedStyle(el).fontSize) < 16) found.push(`text under 16px, iOS zooms in: ${name(el)}`);
            if (el instanceof HTMLInputElement && el.type === "number" && visible(el) && el.inputMode !== "decimal" && el.inputMode !== "numeric") found.push(`no number keypad: ${el.name || el.placeholder}`);
          }
          return [...new Set(found)].slice(0, 6);
        });
        expect(problems).toEqual([]);
      });
    }
  });
}

test.describe("one-handed", () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  for (const path of ["/daily-prep/new", "/journal/review"]) {
    test(`${path} has targets of at least 44px`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main button").first()).toBeVisible();
      const small = await page.evaluate(() =>
        [...document.querySelectorAll("main button, main select, main input:not([type=checkbox]), nav a, nav button")]
          .filter((el) => el.checkVisibility() && el.getBoundingClientRect().height < 44)
          .map((el) => `${(el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 25)} ${Math.round(el.getBoundingClientRect().height)}`)
      );
      expect(small).toEqual([]);
    });
  }
});
