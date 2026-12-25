/**
 * Backs up every Sunday at 12:00 on this Mac (or when it next wakes) and tries
 * the restore each time. A failure shows a notification.
 *
 *   npm run backup:schedule             turn on
 *   npm run backup:schedule -- --off    turn off
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

if (process.platform !== "darwin") throw new Error("This schedule uses launchd, which only macOS has.");

const LABEL = "app.qt-workspace.backup";
const plist = join(homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
const domain = `gui/${userInfo().uid}`;
const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const log = join(homedir(), "QT-backups", "auto", "backup.log");
const xml = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const quoted = (s) => `'${s.replaceAll("'", `'\\''`)}'`;

if (existsSync(plist)) {
  try { execFileSync("launchctl", ["bootout", `${domain}/${LABEL}`], { stdio: "ignore" }); } catch { /* not loaded */ }
}
if (process.argv.includes("--off")) {
  rmSync(plist, { force: true });
  console.log("Weekly backup is off. Existing backups are kept.");
} else {
  const run = `${quoted(process.execPath)} ${quoted(join(repo, "scripts/backup.mjs"))} --drill || osascript -e 'display notification "Yedek alınamadı. QT-backups/auto/backup.log dosyasına bak." with title "QT Workspace"'`;
  mkdirSync(dirname(log), { recursive: true, mode: 0o700 });
  mkdirSync(dirname(plist), { recursive: true });
  writeFileSync(plist, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key><array><string>/bin/sh</string><string>-c</string><string>${xml(run)}</string></array>
  <key>StartCalendarInterval</key><dict><key>Weekday</key><integer>0</integer><key>Hour</key><integer>12</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>${xml(log)}</string>
  <key>StandardErrorPath</key><string>${xml(log)}</string>
</dict></plist>
`);
  execFileSync("launchctl", ["bootstrap", domain, plist]);
  console.log(`Weekly backup is on: Sundays at 12:00. Log: ${log}`);
}
