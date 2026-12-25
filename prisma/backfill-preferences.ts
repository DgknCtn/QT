import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { preferencesSchema } from "../lib/preferences";

/**
 * Copies name, time zone and sessions from Supabase's user_metadata, where the
 * settings page used to write them, to the `users` table.
 *
 *   npx tsx prisma/backfill-preferences.ts           # dry run, writes nothing
 *   npx tsx prisma/backfill-preferences.ts --apply
 *
 * Only for the move itself: run later, it would undo newer settings.
 */
const apply = process.argv.includes("--apply");
const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });

type Metadata = { name?: unknown; timezone?: unknown; preferredSessions?: unknown };

async function main() {
  const rows = await prisma.$queryRaw<{ id: string; meta: Metadata | null }[]>`
    SELECT u.id, a.raw_user_meta_data AS meta FROM public.users u JOIN auth.users a ON a.id::text = u.id ORDER BY u.id`;
  for (const [i, { id, meta }] of rows.entries()) {
    const current = await prisma.user.findUniqueOrThrow({ where: { id }, select: { name: true, timezone: true, preferredSessions: true } });
    const parsed = preferencesSchema.safeParse({
      name: meta?.name ?? current.name ?? "",
      timezone: meta?.timezone ?? current.timezone,
      preferredSessions: meta?.preferredSessions ?? current.preferredSessions,
    });
    if (!parsed.success) {
      console.log(`user ${i + 1}: skipped, ${parsed.error.issues[0].path.join(".")} is not valid`);
      continue;
    }
    const next = parsed.data;
    const changed = (["name", "timezone", "preferredSessions"] as const).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(current[k]));
    console.log(`user ${i + 1}: ${changed.length > 0 ? changed.join(", ") : "nothing to change"}`);
    if (apply && changed.length > 0) await prisma.user.update({ where: { id }, data: next });
  }
  console.log(apply ? "applied" : "dry run, nothing written");
}

main().finally(() => prisma.$disconnect());
