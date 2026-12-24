import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { ownScreenshotPath } from "../lib/storage/screenshots";

/**
 * Rewrites stored public screenshot URLs as storage paths.
 *
 *   npx tsx prisma/convert-screenshot-paths.ts           # dry run, writes nothing
 *   npx tsx prisma/convert-screenshot-paths.ts --apply
 *
 * Values that do not resolve to the row owner's folder are reported and left
 * alone. Safe to run again: rows that already hold paths are skipped.
 */
const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

async function main() {
  const shots = await prisma.screenshot.findMany({ select: { id: true, userId: true, fileUrl: true } });
  const entries = await prisma.playbookEntry.findMany({ select: { id: true, userId: true, imageUrls: true } });
  let unresolved = 0;
  const convert = (row: string, value: string, userId: string) => {
    const path = ownScreenshotPath(value, userId);
    if (!path) {
      unresolved++;
      console.warn(`UNRESOLVED ${row}`);
    }
    return path ?? value;
  };

  const shotUpdates = shots
    .map((s) => ({ id: s.id, from: s.fileUrl, to: convert(`screenshots/${s.id}`, s.fileUrl, s.userId) }))
    .filter((u) => u.from !== u.to);
  const entryUpdates = entries
    .map((p) => ({ id: p.id, from: p.imageUrls, to: p.imageUrls.map((v) => convert(`playbook_entries/${p.id}`, v, p.userId)) }))
    .filter((u) => u.from.some((v, i) => v !== u.to[i]));

  console.log(`screenshots: ${shotUpdates.length}/${shots.length} to convert`);
  console.log(`playbook entries: ${entryUpdates.length}/${entries.length} to convert`);
  console.log(`unresolved values: ${unresolved}`);
  if (!apply) return console.log("Dry run. Nothing was written; pass --apply to convert.");

  await prisma.$transaction([
    ...shotUpdates.map((u) => prisma.screenshot.update({ where: { id: u.id }, data: { fileUrl: u.to } })),
    ...entryUpdates.map((u) => prisma.playbookEntry.update({ where: { id: u.id }, data: { imageUrls: u.to } })),
  ]);
  console.log("Converted.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
