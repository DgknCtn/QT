import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaClient } from "@prisma/client";

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer().on("error", reject).listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close(() => (address && typeof address === "object" ? resolve(address.port) : reject(new Error("no port"))));
    });
  });
}

/** For tests: a real Postgres in memory, built by the real migrations. */
export async function startTestDatabase() {
  const db = await PGlite.create();
  for (const dir of readdirSync("prisma/migrations").sort()) {
    const file = `prisma/migrations/${dir}/migration.sql`;
    if (existsSync(file)) await db.exec(readFileSync(file, "utf8"));
  }
  const port = await freePort();
  const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 5 });
  await server.start();
  const prisma = new PrismaClient({
    datasourceUrl: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable&pgbouncer=true&connection_limit=1`,
  });
  return {
    db,
    prisma,
    async stop() {
      await prisma.$disconnect();
      await server.stop();
      await db.close();
    },
  };
}
