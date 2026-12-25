import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestDatabase } from "./test-database";

let database: Awaited<ReturnType<typeof startTestDatabase>>;
beforeAll(async () => { database = await startTestDatabase(); }, 60_000);
afterAll(() => database?.stop());

it("answers the research search from its index", async () => {
  await database.db.exec("set enable_seqscan = off");
  const { rows } = await database.db.query<{ "QUERY PLAN": string }>(
    `explain select id from market_messages where to_tsvector('simple', content) @@ plainto_tsquery('simple', 'ssmt')`
  );
  expect(rows.map((r) => r["QUERY PLAN"]).join("\n")).toContain("market_messages_content_search_idx");
});
