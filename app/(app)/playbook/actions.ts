"use server";

import { z } from "zod";
import { assertId, line, parseInput, text } from "@/lib/schemas/fields";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { assertOwnScreenshotPaths } from "@/lib/storage/screenshots";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const rules = z.array(line("Kural", 1000)).max(100);
const playbookSchema = z.object({
  title: line("Başlık").refine(Boolean, "Başlık zorunlu."),
  category: line("Kategori"),
  description: text("Açıklama"),
  conditions: rules,
  management: rules,
  invalidation: rules,
  notes: text("Notlar"),
  imageUrls: z.array(z.string().max(2000)).max(20),
  isActive: z.boolean(),
});

export async function savePlaybook(
  id: string | null,
  input: {
    title: string;
    category: string;
    description: string;
    conditions: string[];
    management: string[];
    invalidation: string[];
    notes: string;
    imageUrls: string[];
    isActive: boolean;
  }
) {
  const user = await getSessionUser();
  const data = parseInput(playbookSchema, input);

  const payload = {
    userId: user.id,
    title: data.title,
    category: data.category,
    description: data.description || null,
    conditions: data.conditions.filter(Boolean),
    management: data.management.filter(Boolean),
    invalidation: data.invalidation.filter(Boolean),
    notes: data.notes || null,
    imageUrls: assertOwnScreenshotPaths(data.imageUrls, user.id),
    isActive: data.isActive,
  };

  let entryId = id;
  if (id) {
    await prisma.playbookEntry.update({ where: { id, userId: user.id }, data: payload });
  } else {
    const entry = await prisma.playbookEntry.create({ data: payload });
    entryId = entry.id;
  }

  revalidatePath("/playbook");
  redirect(`/playbook/${entryId}`);
}

export async function deletePlaybook(id: string) {
  assertId(id);
  const user = await getSessionUser();

  await prisma.playbookEntry.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/playbook");
  redirect("/playbook");
}
