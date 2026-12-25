/**
 * Copies every table and every screenshot to this computer. Reads only.
 *
 *   npm run backup              one backup in ~/QT-backups/auto/<time>
 *   npm run backup -- --drill   and then restores it into an empty local database
 *
 * The folder holds personal trading data: it is readable by this user only and
 * lies outside the repository. Files of the market research bucket are not
 * copied; the Discord import can bring those back.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { drill } from "./restore-drill.mjs";

const KEEP = 12;
const ROOT = join(homedir(), "QT-backups", "auto");
const NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}$/;

process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));
process.loadEnvFile(".env");

const save = (path, data) => writeFileSync(path, data, { mode: 0o600 });

async function copyTables(prisma, dir) {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe("set transaction isolation level repeatable read read only");
      const tables = await tx.$queryRawUnsafe("select tablename from pg_tables where schemaname = 'public' order by 1");
      const counts = {};
      for (const { tablename } of tables) {
        const rows = await tx.$queryRawUnsafe(`select row_to_json(x)::text as row from public."${tablename}" x order by 1`);
        const file = rows.map((r) => r.row + "\n").join("");
        save(join(dir, `${tablename}.jsonl`), file);
        counts[tablename] = { rows: rows.length, sha256: createHash("sha256").update(file).digest("hex") };
      }
      return counts;
    },
    { timeout: 120_000, maxWait: 20_000 }
  );
}

async function copyScreenshots(dir) {
  const bucket = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }).storage.from("screenshots");
  let copied = 0;
  async function walk(prefix) {
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await bucket.list(prefix, { limit: 100, offset });
      if (error) throw new Error(`listing screenshots: ${error.message}`);
      for (const item of data) {
        const path = prefix ? `${prefix}/${item.name}` : item.name;
        if (item.id === null) { await walk(path); continue; }
        const file = await bucket.download(path);
        if (file.error) throw new Error(`downloading a screenshot: ${file.error.message}`);
        const target = join(dir, "screenshots", path);
        if (!target.startsWith(join(dir, "screenshots") + "/")) throw new Error("unexpected screenshot path");
        mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
        save(target, Buffer.from(await file.data.arrayBuffer()));
        copied++;
      }
      if (data.length < 100) return;
    }
  }
  await walk("");
  return copied;
}

const name = new Date().toISOString().slice(0, 19).replaceAll(":", "-");
const partial = join(ROOT, `.partial-${name}`);
const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL, errorFormat: "minimal", log: [] });
try {
  mkdirSync(partial, { recursive: true, mode: 0o700 });
  const tables = await copyTables(prisma, partial);
  const screenshots = await copyScreenshots(partial);
  save(join(partial, "manifest.json"), JSON.stringify({ takenAt: new Date().toISOString(), tables, screenshots }, null, 2));
  // The name appears only once the backup is complete.
  const done = join(ROOT, name);
  renameSync(partial, done);
  const rows = Object.values(tables).reduce((n, t) => n + t.rows, 0);
  console.log(`Backup complete: ${Object.keys(tables).length} tables, ${rows} rows, ${screenshots} screenshots in ${done}`);

  if (process.argv.includes("--drill")) await drill(done);

  // Only this script's own folders, and only after a newer one succeeded.
  const old = readdirSync(ROOT).filter((d) => NAME.test(d)).sort().slice(0, -KEEP);
  for (const d of old) {
    JSON.parse(readFileSync(join(ROOT, d, "manifest.json"), "utf8"));
    rmSync(join(ROOT, d), { recursive: true });
  }
} catch (e) {
  rmSync(partial, { recursive: true, force: true });
  console.error("BACKUP FAILED:", String(e?.message ?? e).replace(/postgres(ql)?:\/\/\S+/g, "[url]").slice(0, 400));
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
