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

test("everything can be downloaded, and a wrong password deletes nothing", async ({ page }) => {
  await page.goto("/settings");
  const all = await page.request.get("/api/account/export");
  expect(all.headers()["content-disposition"]).toContain("qt-verilerim");
  expect((await all.json()).user.email).toBe("e2e@example.com");
  expect((await page.request.get("/api/positions/export")).headers()["content-type"]).toContain("text/csv");

  await page.getByRole("button", { name: "Hesabımı sil" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Onaylamak için şifren").fill("wrong");
  await dialog.getByRole("button", { name: "Kalıcı olarak sil" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Şifre yanlış.");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ayarlar");
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("the privacy text is open, the data is not", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gizlilik");
    for (const path of ["/api/account/export", "/api/positions/export"]) {
      const response = await page.request.get(path);
      expect(await response.text()).not.toContain("@example.com");
    }
  });
});
