import { expect, test } from "@playwright/test";

test("saved preferences are still there after a reload and reach the dashboard", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Ad", { exact: true }).fill("Deneme Adı");
  await page.locator('select[name="timezone"]').selectOption("Asia/Tokyo");
  await page.locator('input[name="sessions"][value="LONDON"]').check();
  await page.locator('input[name="sessions"][value="NY_AM"]').uncheck();
  await page.getByRole("button", { name: /kaydet/i }).first().click();
  await expect(page.getByText(/kaydedildi/i).first()).toBeVisible();
  await page.reload();
  await expect(page.locator('select[name="timezone"]')).toHaveValue("Asia/Tokyo");
  await expect(page.locator('input[name="sessions"][value="LONDON"]')).toBeChecked();
  await expect(page.locator('input[name="sessions"][value="NY_AM"]')).not.toBeChecked();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Deneme Adı");
});
