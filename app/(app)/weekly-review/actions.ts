"use server";

import { z } from "zod";
import { parseInput, text } from "@/lib/schemas/fields";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const reviewSchema = z.object({
  wentWell: text("İyi gidenler"),
  toImprove: text("Geliştirilecekler"),
  nextFocus: text("Gelecek hafta"),
  commitment: text("Taahhüt"),
  overallRating: z.number().int().min(1).max(5).nullable(),
});

export async function saveWeeklyReview(
  weekStart: string,
  input: {
    wentWell: string;
    toImprove: string;
    nextFocus: string;
    commitment: string;
    overallRating: number | null;
  }
) {
  const user = await getSessionUser();
  const data = parseInput(reviewSchema, input);
  const week = parseInput(z.iso.date("Hafta geçersiz."), weekStart);

  await prisma.weeklyReview.upsert({
    where: { userId_weekStart: { userId: user.id, weekStart: new Date(week) } },
    update: {
      wentWell:      data.wentWell    || null,
      toImprove:     data.toImprove   || null,
      nextFocus:     data.nextFocus   || null,
      commitment:    data.commitment  || null,
      overallRating: data.overallRating,
    },
    create: {
      userId:        user.id,
      weekStart:     new Date(week),
      wentWell:      data.wentWell    || null,
      toImprove:     data.toImprove   || null,
      nextFocus:     data.nextFocus   || null,
      commitment:    data.commitment  || null,
      overallRating: data.overallRating,
    },
  });

  revalidatePath("/weekly-review");
}
