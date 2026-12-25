"use server";

import { assertId } from "@/lib/schemas/fields";
import { optionalString, requiredString, requiredUrl } from "@/lib/schemas/form";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function saveNotionPage(formData: FormData) {
  await requireAdmin();
  const id       = optionalString(formData, "id");
  const title    = requiredString(formData, "title", "Başlık");
  const url      = requiredUrl(formData, "url", "Bağlantı");
  const category = optionalString(formData, "category");
  const emoji    = optionalString(formData, "emoji");

  if (id) {
    await prisma.notionPage.update({ where: { id }, data: { title, url, category, emoji } });
  } else {
    const max = await prisma.notionPage.aggregate({ _max: { order: true } });
    await prisma.notionPage.create({ data: { title, url, category, emoji, order: (max._max.order ?? 0) + 1 } });
  }
  revalidatePath("/notion");
}

export async function deleteNotionPage(id: string) {
  assertId(id);
  await requireAdmin();
  await prisma.notionPage.delete({ where: { id } });
  revalidatePath("/notion");
}
