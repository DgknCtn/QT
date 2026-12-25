"use server";

import { z } from "zod";
import { assertId, parseInput, text } from "@/lib/schemas/fields";
import { optionalString, requiredEnum, requiredString } from "@/lib/schemas/form";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUserId } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { ConceptCategory, ConfidenceLevel } from "@prisma/client";

/**
 * Concept content is shared and curated, so writes are admin-only. The per-user
 * learning state (`confidenceLevel`, `userNotes`) lives in `ConceptProgress`
 * and is edited separately -- see `updateConfidence` and `saveMyNotes`.
 */
export async function saveConcept(form: FormData): Promise<string> {
  await requireAdmin();

  const id = optionalString(form, "id");
  const content = {
    title: requiredString(form, "title", "Başlık"),
    category: requiredEnum(form, "category", Object.values(ConceptCategory), "Kategori"),
    definition: optionalString(form, "definition"),
    whyItMatters: optionalString(form, "whyItMatters"),
    whenToUse: optionalString(form, "whenToUse"),
    whenNotToUse: optionalString(form, "whenNotToUse"),
    requiredConditions: optionalString(form, "requiredConditions"),
    commonMistakes: optionalString(form, "commonMistakes"),
  };

  const concept = id
    ? await prisma.concept.update({ where: { id }, data: content })
    : await prisma.concept.create({ data: content });

  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${concept.id}`);
  return concept.id;
}

/**
 * Personal notes belong to whoever is signed in, so this needs a session but
 * not admin -- every user keeps their own notes on the shared concept.
 */
export async function saveMyNotes(conceptId: string, notes: string): Promise<void> {
  assertId(conceptId);
  const userId = await requireUserId();
  const userNotes = parseInput(text("Notlar"), notes) || null;

  await prisma.conceptProgress.upsert({
    where: { userId_conceptId: { userId, conceptId } },
    update: { userNotes },
    create: { userId, conceptId, userNotes },
  });

  revalidatePath(`/knowledge/${conceptId}`);
}

export async function updateConfidence(conceptId: string, input: ConfidenceLevel): Promise<void> {
  assertId(conceptId);
  const userId = await requireUserId();
  const level = parseInput(z.enum(ConfidenceLevel), input);

  await prisma.conceptProgress.upsert({
    where: { userId_conceptId: { userId, conceptId } },
    update: { confidenceLevel: level },
    create: { userId, conceptId, confidenceLevel: level },
  });

  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${conceptId}`);
}

export async function deleteConcept(conceptId: string): Promise<void> {
  assertId(conceptId);
  await requireAdmin();
  // ConceptProgress rows cascade with the concept.
  await prisma.concept.delete({ where: { id: conceptId } });
  revalidatePath("/knowledge");
}
