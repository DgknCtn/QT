import { Session } from "@prisma/client";
import { z } from "zod";
import { TIME_ZONES } from "@/lib/time/zones";

/** The settings form's own fields. They live in the `User` table, where server queries can read them. */
export const preferencesSchema = z.object({
  name: z.string().trim().max(100, "Ad en fazla 100 karakter olabilir.").transform((v) => v || null),
  timezone: z.enum(TIME_ZONES, "Saat dilimi geçersiz."),
  preferredSessions: z.array(z.enum(Session, "Seans geçersiz.")).max(4),
});
