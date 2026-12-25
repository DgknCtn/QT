/**
 * Errors, reported without what the user wrote.
 *
 * Prisma puts the whole query, prices and notes included, into its messages.
 * So a report says where and what kind, and any free text loses its numbers,
 * quotes and addresses first.
 */

const MESSAGE_MAX = 300;

export function mask(message: string): string {
  return message
    .replace(/postgres(ql)?:\/\/\S+/gi, "[url]")
    .replace(/[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]+/gi, "[email]")
    .replace(/"[^"]*"|'[^']*'|`[^`]*`/g, "[text]")
    .replace(/\d+(?:[.,]\d+)*/g, "#")
    .slice(0, MESSAGE_MAX);
}

export type ErrorReport = {
  level: "error";
  area: string;
  name: string;
  code?: string;
  model?: string;
  digest?: string;
  message?: string;
};

export function describeError(area: string, e: unknown): ErrorReport {
  const o = (typeof e === "object" && e !== null ? e : {}) as { code?: unknown; digest?: unknown; meta?: { modelName?: unknown } };
  const name = e instanceof Error ? e.name : "UnknownError";
  const text = (v: unknown) => (typeof v === "string" ? v : undefined);
  return {
    level: "error",
    area,
    name,
    code: text(o.code),
    model: text(o.meta?.modelName),
    digest: text(o.digest),
    // Prisma's own text is the query; its name, code and model are enough.
    message: e instanceof Error && !name.startsWith("PrismaClient") ? mask(e.message) : undefined,
  };
}

/** One JSON line in the server log, and a message to ALERT_WEBHOOK_URL if there is one. Never throws. */
export async function reportError(area: string, e: unknown): Promise<void> {
  const report = describeError(area, e);
  console.error(JSON.stringify(report));
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return;
  const line = `QT: ${report.area} · ${report.name}${report.code ? ` ${report.code}` : ""}`;
  try {
    // Discord reads `content`, Slack reads `text`.
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: line, text: line }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // The log line above is already there.
  }
}
