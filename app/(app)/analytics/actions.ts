"use server";

import { assertId } from "@/lib/schemas/fields";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QUARTER_ORDER, SESSION_ORDER } from "@/lib/broker/stats";

const optional = (values: string[]) => z.union([z.literal(""), z.enum(values)]);
const ruleSchema = z
  .object({ session: optional(SESSION_ORDER.map((s) => s.key)), quarter: optional(QUARTER_ORDER) })
  .refine((r) => r.session || r.quarter);

/** Starts watching "no trades here" from now on. A form without a choice does nothing. */
export async function startExperiment(form: FormData): Promise<void> {
  const userId = await requireUserId();
  const rule = ruleSchema.safeParse({ session: form.get("session"), quarter: form.get("quarter") });
  if (!rule.success) return;
  await prisma.experiment.create({
    data: {
      userId,
      session: SESSION_ORDER.find((s) => s.key === rule.data.session)?.key ?? null,
      quarter90: QUARTER_ORDER.find((q) => q === rule.data.quarter) ?? null,
    },
  });
  revalidatePath("/analytics");
}

export async function deleteExperiment(id: string): Promise<void> {
  assertId(id);
  const userId = await requireUserId();
  await prisma.experiment.deleteMany({ where: { id, userId } });
  revalidatePath("/analytics");
}
