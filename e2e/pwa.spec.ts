import { expect, test } from "@playwright/test";

test("the manifest's icons exist in the size they claim", async ({ page, request }) => {
  await page.goto("/dashboard");
  const manifest = await (await request.get("/manifest.json")).json();
  expect(manifest.orientation).toBeUndefined();
  expect(manifest.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of manifest.icons) {
    const width = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img.naturalWidth;
    }, icon.src);
    expect(`${width}x${width}`).toBe(icon.sizes);
  }
});

test("a news reminder is shown through the service worker, once", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await page.addInitScript(() => localStorage.setItem("qt-notification-prefs", JSON.stringify({ newsEnabled: true })));
  await page.goto("/dashboard");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const shown = () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => n.body));
  await expect.poll(shown).toEqual([expect.stringContaining("Core PCE")]);
  await page.reload();
  await page.waitForTimeout(1500);
  expect(await shown()).toHaveLength(1);
});

test("health answers without a session", async ({ playwright, baseURL }) => {
  const visitor = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const answer = await visitor.get("/api/health");
  expect([answer.status(), await answer.json()]).toEqual([200, { ok: true }]);
  await visitor.dispose();
});
