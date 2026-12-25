import { expect, test } from "@playwright/test";

for (const [old, source] of [["/binance-log", "BINANCE_FUTURES"], ["/okx-log", "OKX"]]) {
  test(`${old} still leads to its positions`, async ({ page }) => {
    await page.goto(`${old}?page=1`);
    await expect(page).toHaveURL(new RegExp(`/trade-log\\?(page=1&source=${source}|source=${source}&page=1)$`));
    await expect(page.locator('main a[href^="/trade-log/"]').first()).toBeVisible();
  });
}

test("one list holds every exchange and can be narrowed to one", async ({ page }) => {
  await page.goto("/trade-log");
  await expect(page.getByRole("heading", { level: 1, name: "İşlemler" })).toBeVisible();
  const rows = page.locator('main a[href^="/trade-log/"]');
  await expect(rows.first()).toBeVisible();
  const all = await rows.count();
  await page.getByRole("link", { name: /^OKX/ }).first().click();
  await expect(page).toHaveURL(/source=OKX/);
  await expect.poll(() => rows.count()).toBeLessThan(all);
  expect(await rows.count()).toBeGreaterThan(0);
});

test("the upload button on the full list asks which exchange", async ({ page }) => {
  await page.goto("/trade-log");
  await page.getByRole("button", { name: "CSV yükle" }).click();
  const dialog = page.getByRole("dialog", { name: "Hangi borsa?" });
  for (const name of ["Tradovate", "Binance", "OKX"]) await expect(dialog.getByRole("button", { name: new RegExp(name) })).toBeVisible();
});

test("every main page has exactly one main heading and speaks Turkish", async ({ page }) => {
  for (const path of ["/dashboard", "/daily-prep", "/calendar", "/trade-log", "/journal", "/analytics", "/weekly-review", "/accounts", "/risk-calculator", "/katmanlar", "/settings"]) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  }
});

test("a position can be deleted from its own page, and only after asking", async ({ page }) => {
  await page.goto("/trade-log");
  const total = page.getByText(/^\d+ pozisyon$/);
  const before = parseInt((await total.textContent()) ?? "", 10);
  await page.locator('main a[href^="/trade-log/"]').last().click();
  await expect(page).toHaveURL(/\/trade-log\/.+/);
  await page.getByRole("button", { name: "İşlemi sil" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Sil", exact: true }).click();
  await expect(page).toHaveURL(/\/trade-log$/);
  await expect(total).toHaveText(`${before - 1} pozisyon`);
});
