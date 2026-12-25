import { prisma } from "@/lib/prisma";
import { reportError } from "@/lib/observability/report";

export const dynamic = "force-dynamic";

/** Open to everyone, so it says only whether the app can reach its database. */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ ok: true }, { headers });
  } catch (e) {
    await reportError("health", e);
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
