import { expect, test } from "@playwright/test";

test("a prep with a linked trade opens and leads to it", async ({ page }) => {
  await page.goto("/daily-prep");
  await page.locator('main a[href="/daily-prep/e2e-prep"]').first().click();
  await expect(page.getByText("Bağlı İşlemler")).toBeVisible();
  await page.locator('main a[href^="/journal/"]').first().click();
  await expect(page).toHaveURL(/\/journal\/.+/);
});

test("deleting a prep from the list asks first", async ({ page }) => {
  await page.goto("/daily-prep");
  const row = page.locator("tbody tr", { has: page.locator('a[href="/daily-prep/e2e-prep"]') });
  await row.getByTitle("Sil").click();
  await expect(page.getByRole("dialog")).toContainText("Hazırlık silinsin mi?");
  await page.getByRole("dialog").getByRole("button", { name: "Vazgeç" }).click();
  await expect(row).toBeVisible();
});
