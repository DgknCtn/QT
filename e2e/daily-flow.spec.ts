import { expect, test } from "@playwright/test";
import { PASSWORD, USER } from "./env.mjs";

/** A trader's day, in order: sign in, prepare, import, review. */
test.describe.configure({ mode: "serial" });

test.describe("signing in", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("a wrong password says so, the right one opens the dashboard", async ({ page }) => {
    await page.goto("/journal");
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("E-posta").fill(USER.email);
    await page.locator('input[name="password"]').fill("wrong");
    await page.getByRole("button", { name: "Devam et" }).click();
    await expect(page.locator("form").getByRole("alert")).toBeVisible();
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole("button", { name: "Devam et" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });
});

test("a prep is saved and can be opened again", async ({ page }) => {
  await page.goto("/daily-prep/new");
  await page.getByRole("button", { name: "Londra", exact: true }).click();
  await page.getByRole("button", { name: "SHORT", exact: true }).first().click();
  await page.getByPlaceholder(/Bias neden bu/).fill("Akış testi açıklaması");
  await page.getByRole("button", { name: "Taslak kaydet" }).first().click();
  await expect(page.getByText("Kaydedildi ✓")).toBeVisible();
  await page.goto("/daily-prep");
  await expect(page.getByText("Londra").first()).toBeVisible();
});

const HEADER = "id,Order id,Time,Trade Type,Symbol,Action,Amount,Trading Unit,Filled Price,PnL,Fee,Fee Unit,Position Change,Position Balance,Balance Change,Balance,Balance Unit";
const fill = (id: number, time: string, action: string, price: number, pnl: number) =>
  [id, "1", time, "Swap", "TAO-USDT-SWAP", action, 98, "cont", price, pnl, -0.5, "USDT", 0, 0, 0, 100, "USDT"].join(",");
const CSV = ["UID:1,Account Type:Main,Time Zone:UTC+3", HEADER, fill(1, "2026-08-10 15:30:21", "Open long", 204, 0), fill(2, "2026-08-12 06:06:16", "Close long", 205.1, 1.078)].join("\n");

test("an OKX file becomes a position, and importing it twice adds nothing", async ({ page }) => {
  const file = { name: "okx.csv", mimeType: "text/csv", buffer: Buffer.from(CSV) };
  // A file chosen before the page's script has loaded goes unnoticed.
  const choose = () => expect(async () => {
    await page.locator('input[type="file"]').setInputFiles([]);
    await page.locator('input[type="file"]').setInputFiles(file);
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.goto("/trade-log?source=OKX");
  await choose();
  await page.getByRole("dialog").getByRole("button", { name: "1 pozisyonu İçe Aktar" }).click();
  await expect(page.getByText("1 pozisyon içe aktarıldı")).toBeVisible();
  await expect(page.getByRole("link", { name: /^TAO/ })).toHaveCount(1);
  await choose();
  await page.getByRole("dialog").getByRole("button", { name: /İçe Aktar/ }).click();
  await expect(page.getByText(/zaten kayıtlı/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^TAO/ })).toHaveCount(1);
});

test("an imported position is reviewed into the journal", async ({ page }) => {
  await page.goto("/journal/review?all=1");
  const left = page.getByText(/kart kaldı/);
  const before = parseInt((await left.textContent()) ?? "", 10);
  await page.getByRole("button", { name: /Reversal/ }).click();
  await page.getByRole("button", { name: /Uydum/ }).click();
  await page.keyboard.press("Enter");
  await expect(left).toContainText(`${before - 1} kart kaldı`);
});
