/** Local stand-ins for Supabase and Postgres, then the built app. */
import { execSync, spawn } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { APP_ENV, APP_PORT, AUTH_PORT, DB, EXTERNAL_DB, PASSWORD, USER } from "./env.mjs";

const env = { ...process.env, ...APP_ENV };

const account = { ...USER, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: { name: "E2E" }, created_at: "2026-01-01T00:00:00Z" };

createServer(async (req, res) => {
  res.setHeader("content-type", "application/json");
  if (req.url?.startsWith("/auth/v1/token?grant_type=password")) {
    let body = "";
    for await (const chunk of req) body += chunk;
    if (JSON.parse(body).password === PASSWORD) {
      res.end(JSON.stringify({ access_token: "signed-in", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: account }));
    } else {
      res.statusCode = 400;
      res.end(JSON.stringify({ error_code: "invalid_credentials", msg: "Invalid login credentials" }));
    }
  } else if (req.url?.startsWith("/auth/v1/user") && req.headers.authorization !== "Bearer e2e-anon-key") {
    res.end(JSON.stringify(account));
  } else {
    res.statusCode = 404;
    res.end("{}");
  }
}).listen(AUTH_PORT, "127.0.0.1");

if (EXTERNAL_DB) {
  execSync("npx prisma migrate deploy", { env, stdio: "inherit" });
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const { PGLiteSocketServer } = await import("@electric-sql/pglite-socket");
  const db = await PGlite.create();
  for (const dir of readdirSync("prisma/migrations").sort()) {
    const file = `prisma/migrations/${dir}/migration.sql`;
    if (existsSync(file)) await db.exec(readFileSync(file, "utf8"));
  }
  await new PGLiteSocketServer({ db, ...DB, maxConnections: 20 }).start();
}

const app = spawn("npx", ["next", "start", "-p", String(APP_PORT)], { env, stdio: "inherit" });
app.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { app.kill(signal); process.exit(0); });
