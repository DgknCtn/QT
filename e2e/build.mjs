import { execSync } from "node:child_process";
import { APP_ENV } from "./env.mjs";
execSync("npx next build", { env: { ...process.env, ...APP_ENV }, stdio: "inherit" });
