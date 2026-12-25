import type { GoStatusAtEntry, PlanFollowed, QuarterCycle, Session } from "@prisma/client";
import { QuarterMatrix } from "@/components/broker-log/quarter-matrix";
import { breakdown, SMALL_SAMPLE, type PnlTrade } from "@/lib/broker/edge";
import { buildQuarterCells } from "@/lib/broker/stats";
import { formatUsd } from "@/lib/money";

export type RealTrade = PnlTrade & {
  session: Session | null;
  quarter90: QuarterCycle | null;
  trade: { setupType: string | null; goStatusAtEntry: GoStatusAtEntry | null; planFollowed: PlanFollowed | null } | null;
};

const GO: Record<GoStatusAtEntry, string> = {
  GO: "Planlı: GO",
  WAIT_BUT_ENTERED: "Planlı: WAIT iken girildi",
  NO_GO_BUT_ENTERED: "Planlı: NO-GO iken girildi",
  NO_CHECKLIST: "Plansız",
};
const FOLLOWED: Record<PlanFollowed, string> = { YES: "Plana uydum", PARTIAL: "Kısmen uydum", NO: "Uymadım" };
const UNKNOWN = "Belirtilmemiş";

const usd = (n: number | null) => (n == null ? "—" : formatUsd(n, { signed: true }));

function Breakdown({ title, rows }: { title: string; rows: ReturnType<typeof breakdown> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs" style={{ minWidth: 520 }}>
        <thead>
          <tr style={{ color: "var(--color-text-muted)" }}>
            <th className="text-left py-1.5 font-semibold">{title}</th>
            {["İşlem", "Net", "Medyan", "En kötü", "En kötü hariç", "Ort. R"].map((h) => (
              <th key={h} className="text-right pl-3 py-1.5 font-normal">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, stat }) => (
            <tr key={label} className="border-t" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
              <td className="py-1.5" style={{ color: stat.small ? "var(--color-text-muted)" : "var(--color-text-primary)" }}>{label}{stat.small && " · az örnek"}</td>
              <td className="text-right pl-3">{stat.count}</td>
              <td className="text-right pl-3 font-mono" style={{ color: stat.net >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>{usd(stat.net)}</td>
              <td className="text-right pl-3 font-mono">{usd(stat.median)}</td>
              <td className="text-right pl-3 font-mono">{usd(stat.worst)}</td>
              <td className="text-right pl-3 font-mono">{usd(stat.netWithoutWorst)}</td>
              <td className="text-right pl-3 font-mono">{stat.r ? `${stat.r.average.toFixed(2)} (${stat.r.count})` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Exchange results by when they were opened and by what the journal says about them. */
export function RealResults({ trades, cellHref }: { trades: RealTrade[]; cellHref: (session: Session, quarter: QuarterCycle) => string }) {
  const { cells, maxAbs } = buildQuarterCells(trades);
  const linked = trades.flatMap((t) => (t.trade ? [{ ...t, trade: t.trade }] : []));
  return (
    <div className="space-y-5">
      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
        Açılış saatine göre (ET). Hücreye tıkla, işlemleri gör. {SMALL_SAMPLE} işlemden az olan sonuçlar soluktur: kalıp değil, ipucu.
      </p>
      <QuarterMatrix cells={cells} maxAbs={maxAbs} cellHref={cellHref} />
      {linked.length > 0 ? (
        <>
          <Breakdown title="Girişten önceki karar" rows={breakdown(linked, (t) => (t.trade.goStatusAtEntry ? GO[t.trade.goStatusAtEntry] : UNKNOWN))} />
          <Breakdown title="Plana uyum" rows={breakdown(linked, (t) => (t.trade.planFollowed ? FOLLOWED[t.trade.planFollowed] : UNKNOWN))} />
          <Breakdown title="Setup" rows={breakdown(linked, (t) => t.trade.setupType ?? UNKNOWN)} />
        </>
      ) : null}
      {linked.length < trades.length && (
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
          {trades.length} pozisyonun {trades.length - linked.length} tanesi günlüğe bağlı değil; plan ve setup kırılımına girmiyor.
        </p>
      )}
    </div>
  );
}
