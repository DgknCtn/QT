import { prisma } from "@/lib/prisma";
import type { BrokerSource } from "@/lib/broker/sources";
import { ZonedTime } from "@/components/zoned-time";
import { UndoImportButton } from "./undo-import-button";

/** The latest imports, each of which can be undone on its own. */
export async function ImportHistory({ userId, sources }: { userId: string; sources: BrokerSource[] }) {
  const batches = await prisma.importBatch.findMany({
    where: { userId, source: { in: sources } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true, fileName: true, createdAt: true, timeZone: true, warnings: true, skippedCount: true,
      _count: { select: { trades: true } },
    },
  });
  if (batches.length === 0) return null;

  return (
    <details className="rounded-xl border px-4 py-3" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      <summary className="text-xs font-medium cursor-pointer" style={{ color: "var(--color-text-secondary)" }}>
        Son içe aktarmalar ({batches.length})
      </summary>
      <ul className="mt-2 space-y-2">
        {batches.map((b) => (
          <li key={b.id} className="flex items-start justify-between gap-3 text-xs" style={{ color: "var(--color-text-muted)" }}>
            <div className="min-w-0">
              <p className="truncate" style={{ color: "var(--color-text-primary)" }}>{b.fileName || "Adsız dosya"}</p>
              <p>
                <ZonedTime at={b.createdAt} pattern="dd.MM.yyyy HH:mm" /> · {b._count.trades} pozisyon
                {b.skippedCount > 0 && ` · ${b.skippedCount} tekrar atlandı`} · {b.timeZone}
              </p>
              {b.warnings.map((w, i) => (
                <p key={i} style={{ color: "var(--color-warning)" }}>{w}</p>
              ))}
            </div>
            <UndoImportButton batchId={b.id} count={b._count.trades} />
          </li>
        ))}
      </ul>
    </details>
  );
}
