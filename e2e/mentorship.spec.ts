import { expect, test } from "@playwright/test";

test("a mentor adds a course, a chapter and a lesson, and is asked before deleting", async ({ page }) => {
  const course = `Deneme kursu ${crypto.randomUUID().slice(0, 8)}`;
  await page.goto("/mentorship");
  await expect(page.getByText("Mentor paneli")).toBeVisible();
  await page.locator('main a[href="/mentorship/admin/courses"]').click();
  // Both this page and the next have a field called "Başlık".
  await expect(page.getByRole("heading", { level: 1, name: "Kurslar" })).toBeVisible();
  await page.getByLabel("Başlık").fill(course);
  await page.getByRole("button", { name: "Kursu ekle" }).click();
  await page.getByRole("link", { name: course }).first().click();
  await page.getByLabel("Bölüm başlığı").fill("Birinci bölüm");
  await page.getByRole("button", { name: "Ekle", exact: true }).click();
  await page.getByRole("link", { name: "Ders ekle" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ders ekle" })).toBeVisible();
  await page.getByLabel("Başlık").fill("İlk ders");
  await page.getByLabel("Öğrenciler görsün").uncheck();
  await page.getByRole("button", { name: "Dersi ekle" }).click();
  await expect(page.getByRole("link", { name: "İlk ders" })).toBeVisible();
  await expect(page.getByText("Taslak", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Dersi sil" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Vazgeç" }).click();
  await expect(page.getByRole("link", { name: "İlk ders" })).toBeVisible();
  await page.getByRole("button", { name: "Dersi sil" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sil", exact: true }).click();
  await expect(page.getByText("Bu bölümde henüz ders yok.")).toBeVisible();
});
