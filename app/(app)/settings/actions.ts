"use server";

import { prisma } from "@/lib/prisma";
import { ensureUser, getSessionUser, requireUserId } from "@/lib/auth";
import { deleteUserCompletely } from "@/lib/account/delete";
import { reportError } from "@/lib/observability/report";
import type { ActionResult } from "@/lib/schemas/result";
import { getAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { preferencesSchema } from "@/lib/preferences";
import { parseInput } from "@/lib/schemas/fields";
import { FormValidationError, requiredNumber, requiredInt } from "@/lib/schemas/form";
import { revalidatePath } from "next/cache";

type State = { error: string; success: boolean };

export async function saveSettings(_prev: State, formData: FormData): Promise<State> {
  try {
    const { id: userId } = await ensureUser();

    const maxRiskPerTrade = requiredNumber(formData, "maxRiskPerTrade", "İşlem başına risk");
    if (maxRiskPerTrade <= 0 || maxRiskPerTrade > 10) {
      throw new FormValidationError("İşlem başına risk 0 ile 10 arasında olmalı.");
    }

    const preferences = parseInput(preferencesSchema, {
      name: formData.get("name"),
      timezone: formData.get("timezone"),
      preferredSessions: formData.getAll("sessions"),
    });

    await prisma.user.update({ where: { id: userId }, data: { ...preferences, maxRiskPerTrade } });
    revalidatePath("/dashboard");

    revalidatePath("/settings");
    revalidatePath("/risk-calculator");
    return { error: "", success: true };
  } catch (e) {
    if (e instanceof FormValidationError) return { error: e.message, success: false };
    return { error: "Ayarlar kaydedilemedi.", success: false };
  }
}

/**
 * Risk Guard limitleri.
 */
export async function saveRiskLimits(_prev: State, formData: FormData): Promise<State> {
  try {
    const userId = await requireUserId();

    const dailyLossLimitUsd = requiredNumber(formData, "dailyLossLimitUsd", "Günlük zarar limiti");
    const maxConsecutiveLosses = requiredInt(formData, "maxConsecutiveLosses", "Ardışık kayıp sınırı");

    if (dailyLossLimitUsd < 0) throw new FormValidationError("Günlük zarar limiti negatif olamaz.");
    if (maxConsecutiveLosses < 0 || maxConsecutiveLosses > 20) {
      throw new FormValidationError("Ardışık kayıp sınırı 0 ile 20 arasında olmalı.");
    }

    await prisma.user.update({
      where: { id: userId },
      data: { dailyLossLimitUsd, maxConsecutiveLosses },
    });

    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return { error: "", success: true };
  } catch (e) {
    if (e instanceof FormValidationError) return { error: e.message, success: false };
    return { error: "Limitler kaydedilemedi.", success: false };
  }
}

/** Asks for the password again: a session left open on a shared device must not be enough. */
export async function deleteMyAccount(password: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (typeof password !== "string" || !password || !user.email) return { ok: false, error: "Şifreni yaz." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: user.email, password });
  if (error || data.user?.id !== user.id) {
    return { ok: false, error: error && error.code !== "invalid_credentials" ? "Şifre şu an doğrulanamadı. Biraz sonra tekrar dene." : "Şifre yanlış." };
  }
  try {
    await deleteUserCompletely(getAdminClient(), user.id);
    return { ok: true };
  } catch (e) {
    await reportError("account.delete", e);
    return { ok: false, error: "Hesap tamamen silinemedi. Tekrar dene." };
  }
}
