/**
 * Proves a backup can be read back: builds an empty Postgres in memory from the
 * migrations, loads the backup and compares every table with what was copied.
 * It never connects to anything outside this process.
 *
 *   npm run restore:drill -- ~/QT-backups/auto/<time>
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";

export async function drill(dir) {
  const { tables } = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const db = await PGlite.create();
  try {
    for (const m of readdirSync("prisma/migrations").sort()) {
      const file = `prisma/migrations/${m}/migration.sql`;
      if (existsSync(file)) await db.exec(readFileSync(file, "utf8"));
    }
    await db.exec("set session_replication_role = replica");
    const problems = [];
    for (const [table, expected] of Object.entries(tables)) {
      // Prisma's own bookkeeping; `migrate deploy` writes it.
      if (table === "_prisma_migrations") continue;
      const file = readFileSync(join(dir, `${table}.jsonl`), "utf8");
      if (createHash("sha256").update(file).digest("hex") !== expected.sha256) { problems.push(`${table}: file changed since the backup`); continue; }
      const lines = file.split("\n").filter(Boolean);
      if (lines.length === 0) continue;
      const { rows } = await db.query(
        "select column_name as name from information_schema.columns where table_schema = 'public' and table_name = $1 and is_generated = 'NEVER'", [table]);
      if (rows.length === 0) { problems.push(`${table}: no such table in the migrations`); continue; }
      const columns = rows.map((r) => `"${r.name}"`).join();
      const missing = Object.keys(JSON.parse(lines[0])).filter((k) => !rows.some((r) => r.name === k));
      if (missing.length > 0) problems.push(`${table}: columns not in the migrations: ${missing.join()}`);
      await db.query(`insert into public."${table}" (${columns}) select ${columns} from json_populate_recordset(null::public."${table}", $1::json)`, [`[${lines.join()}]`]);
      const back = (await db.query(`select row_to_json(x)::text as row from public."${table}" x`)).rows.map((r) => canonical(r.row)).sort();
      const were = lines.map(canonical).sort();
      if (back.length !== were.length || back.some((r, i) => r !== were[i])) problems.push(`${table}: restored rows differ`);
    }
    await db.exec("set session_replication_role = origin");
    if (problems.length > 0) throw new Error(`restore drill: ${problems.join("; ")}`);
    console.log(`Restore drill passed: ${Object.keys(tables).length - 1} tables read back identically`);
  } finally {
    await db.close();
  }
}

/** Columns may be stored in another order after a migration; that is no difference. */
function canonical(row) {
  const o = JSON.parse(row);
  return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!process.argv[2]) throw new Error("Give the backup folder.");
  await drill(process.argv[2]);
}
