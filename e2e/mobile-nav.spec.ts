import { expect, test } from "@playwright/test";

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the menu is labelled even when the desktop column is collapsed", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("sidebar-collapsed", "true"));
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Menüyü aç" }).click();
    const menu = page.getByRole("dialog", { name: "Menü" });
    await expect(menu.getByText("Analytics")).toBeVisible();
    expect((await menu.boundingBox())!.width).toBeGreaterThanOrEqual(260);
  });

  test("Escape closes the menu and gives focus back", async ({ page }) => {
    await page.goto("/dashboard");
    const more = page.getByRole("button", { name: "Diğer" });
    await more.click();
    const menu = page.getByRole("dialog", { name: "Menü" });
    await expect(menu).toBeVisible();
    for (let i = 0; i < 30; i++) await page.keyboard.press("Tab");
    expect(await menu.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(more).toBeFocused();
  });

  test("the bottom bar leads to review and marks where you are", async ({ page }) => {
    await page.goto("/dashboard");
    const bar = page.getByRole("navigation", { name: "Alt menü" });
    await bar.getByRole("link", { name: "İncele" }).click();
    await expect(page.getByText("kart kaldı")).toBeVisible();
    await expect(bar.getByRole("link", { name: "İncele" })).toHaveAttribute("aria-current", "page");
  });
});

test("a wide screen has the column and no bottom bar", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("navigation", { name: "Alt menü" })).toBeHidden();
  await expect(page.locator("aside").getByRole("link", { name: "Analytics" })).toBeVisible();
});
