import { expect, test } from "@playwright/test";

test("deleting asks in the app's own dialog, and Escape keeps the account", async ({ page }) => {
  await page.goto("/accounts");
  const card = page.getByRole("heading", { name: "Örnek Firma" });
  const remove = page.getByRole("button", { name: "Sil", exact: true });
  await remove.click();
  await expect(page.getByRole("dialog", { name: "Bu hesap silinsin mi?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(card).toBeVisible();
});

test("a position can be deleted from its list", async ({ page }) => {
  await page.goto("/okx-log");
  const rows = page.getByRole("button", { name: "İşlemi sil" });
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  await rows.first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Sil" }).click();
  await expect(rows).toHaveCount(before - 1);
});
