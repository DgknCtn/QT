import { expect, test } from "@playwright/test";

test("a prep with a linked trade opens and leads to it", async ({ page }) => {
  await page.goto("/daily-prep");
  await page.locator('main a[href^="/daily-prep/"]:not([href*="new"]):not([href$="edit"])').first().click();
  await expect(page.getByText("Bağlı İşlemler")).toBeVisible();
  await page.locator('main a[href^="/journal/"]').first().click();
  await expect(page).toHaveURL(/\/journal\/.+/);
});
