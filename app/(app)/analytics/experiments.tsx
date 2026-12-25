import type { Experiment } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { measureExperiment } from "@/lib/broker/edge";
import { QUARTER_ORDER, SESSION_ORDER } from "@/lib/broker/stats";
import { formatEt } from "@/lib/time/format";
import { formatUsd } from "@/lib/money";
import { deleteExperiment, startExperiment } from "./actions";

const SELECT = {
  entryTime: true, exitTime: true, netPnl: true, riskUsd: true, session: true, quarter90: true, instrument: true,
} as const;

/** Only the trades the comparison needs: as many before the start as are watched after it. */
async function measure(e: Experiment) {
  const known = { userId: e.userId, netPnl: { not: null } };
  const [before, after] = await Promise.all([
    prisma.brokerTrade.findMany({ where: { ...known, entryTime: { lt: e.startedAt } }, orderBy: { entryTime: "desc" }, take: e.targetCount, select: SELECT }),
    prisma.brokerTrade.findMany({ where: { ...known, entryTime: { gte: e.startedAt } }, orderBy: { entryTime: "asc" }, take: e.targetCount, select: SELECT }),
  ]);
  return { experiment: e, result: measureExperiment([...before, ...after], e) };
}

export async function Experiments({ userId }: { userId: string }) {
  const experiments = await prisma.experiment.findMany({ where: { userId }, orderBy: { startedAt: "desc" }, take: 5 });
  const measured = await Promise.all(experiments.map(measure));
  const usd = (n: number) => formatUsd(n, { signed: true });

  return (
    <div className="space-y-3">
      {measured.map(({ experiment: e, result }) => {
        const place = [SESSION_ORDER.find((s) => s.key === e.session)?.label, e.quarter90].filter(Boolean).join(" ");
        return (
          <div key={e.id} className="rounded-lg border p-3 text-xs space-y-1" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold" style={{ color: "var(--color-text-primary)" }}>Kural: {place} içinde işlem yok</p>
              <form action={deleteExperiment.bind(null, e.id)}>
                <button type="submit" style={{ color: "var(--color-text-muted)" }}>Sil</button>
              </form>
            </div>
            <p>
              {formatEt(e.startedAt, "dd.MM.yyyy")} tarihinden beri {result.done}/{e.targetCount} işlem
              {result.finished ? ", deney tamam." : "."}
            </p>
            {result.done > 0 && (
              <>
                <p>
                  İşlem başına {usd(result.after.net / result.after.count)}
                  {result.before.count > 0 && `, önceki ${result.before.count} işlemde ${usd(result.before.net / result.before.count)}`}
                  {result.after.small && " (az örnek)"}
                </p>
                <p style={result.broken.count > 0 ? { color: "var(--color-danger)" } : undefined}>
                  {result.broken.count > 0
                    ? `Kuralı ${result.broken.count} kez bozdun, sonucu ${usd(result.broken.net)}`
                    : "Kuralı hiç bozmadın"}
                </p>
              </>
            )}
          </div>
        );
      })}
      <form action={startExperiment} className="flex flex-wrap items-end gap-2 text-xs">
        <label>
          <span className="step-label">Seans</span>
          <select name="session" className="field-input">
            <option value="">Hepsi</option>
            {SESSION_ORDER.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
        <label>
          <span className="step-label">Çeyrek</span>
          <select name="quarter" required className="field-input" defaultValue="Q2">
            {QUARTER_ORDER.map((q) => <option key={q} value={q}>{q}</option>)}
          </select>
        </label>
        <button type="submit" className="px-3 py-2 rounded-lg font-medium" style={{ background: "var(--color-accent-strong)", color: "#fff" }}>
          Burada işlem yok, 30 işlem izle
        </button>
      </form>
    </div>
  );
}
