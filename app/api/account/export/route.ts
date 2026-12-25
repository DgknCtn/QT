import { requireUserId } from "@/lib/auth";
import { collectUserData } from "@/lib/account/export";
import { signScreenshots } from "@/lib/supabase/screenshot-urls";
import { formatEt } from "@/lib/time/format";

export const maxDuration = 60;

/** Everything the site stores about the caller, as one JSON file. */
export async function GET() {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const data = await collectUserData(userId);
  const images = [...data.screenshot.map((s) => s.fileUrl), ...data.playbookEntry.flatMap((p) => p.imageUrls)];
  const now = new Date();
  const body = JSON.stringify({ exportedAt: now, ...data, imageDownloadLinksValidFor10Minutes: await signScreenshots(images, userId) }, null, 2);

  // Sent in pieces: the host limits the size of a response that is sent whole.
  const bytes = new TextEncoder().encode(body);
  const PIECE = 256 * 1024;
  let sent = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= bytes.length) return controller.close();
      controller.enqueue(bytes.slice(sent, (sent += PIECE)));
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="qt-verilerim_${formatEt(now, "yyyy-MM-dd")}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
