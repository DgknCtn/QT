/**
 * Everything the end-to-end run connects to is on this machine. These values
 * win over .env, so a run can never reach the real project.
 */
export const APP_PORT = 3199;
export const AUTH_PORT = 3198;
const DB_PORT = 3197;

export const USER = { id: "00000000-0000-4000-8000-000000000001", email: "e2e@example.com" };
/** Only the local stand-in for Supabase knows it. */
export const PASSWORD = "e2e-password";

const localDb = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable&pgbouncer=true&connection_limit=1`;
/** CI brings its own Postgres; elsewhere the server starts one in memory. */
export const EXTERNAL_DB = process.env.E2E_DATABASE_URL;
export const DB_URL = EXTERNAL_DB ?? localDb;
export const DB = { port: DB_PORT, host: "127.0.0.1" };

if (!["localhost", "127.0.0.1"].includes(new URL(DB_URL).hostname)) {
  throw new Error("End-to-end tests only run against a local database.");
}

export const APP_ENV = {
  DATABASE_URL: DB_URL,
  DIRECT_URL: DB_URL,
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${AUTH_PORT}`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "e2e-anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "e2e-service-key",
  NEXT_DIST_DIR: ".next-e2e",
};
