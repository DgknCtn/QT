import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/ui-kit/stat-card";
import { QuarterMatrix } from "./quarter-matrix";
import { SymbolTable } from "./symbol-table";
import { BROKER_SOURCES, type BrokerSource } from "@/lib/broker/sources";
import { buildQuarterCells, buildSymbolStats, buildFeeSummary } from "@/lib/broker/stats";
import { formatUsd } from "@/lib/money";

const STAT_FIELDS = {
  netPnl: true, grossPnl: true, fees: true, fundingFee: true,
  instrument: true, session: true, quarter90: true, costDataIncomplete: true,
} as const;

/**
 * One exchange's results: totals, session by quarter, symbols and costs.
 *
 * Only ever for a single exchange. Hundreds of crypto round trips would drown
 * the futures ones, and a win rate over both would describe neither.
 */
export async function BrokerStats({ userId, source }: { userId: string; source: BrokerSource }) {
  const info = BROKER_SOURCES[source];
  const allTrades = await prisma.brokerTrade.findMany({ where: { userId, source }, select: STAT_FIELDS });
  if (allTrades.length === 0) return null;

  const totalCount = allTrades.length;
  const { cells, maxAbs } = buildQuarterCells(allTrades);
  const symbolStats = buildSymbolStats(allTrades);
  const fee = buildFeeSummary(allTrades);
  const approxCount = allTrades.filter((t) => t.costDataIncomplete).length;

  const decided = allTrades.filter((t) => t.netPnl != null);
  const wins = decided.filter((t) => (t.netPnl ?? 0) > 0).length;
  const winRate = decided.length > 0 ? Math.round((wins / decided.length) * 100) : null;

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Net P&L"
          value={formatUsd(fee.net, { signed: true })}
          valueColor={fee.net >= 0 ? "var(--color-success)" : "var(--color-danger)"}
          sub={`${totalCount} pozisyon${approxCount > 0 ? ` · yaklaşık, ${approxCount} tanesinde maliyet eksik` : ""}`}
        />
        <StatCard
          label="Kazanma oranı"
          value={winRate != null ? `%${winRate}` : null}
          sub={`${wins}/${decided.length} kazanan`}
        />
        <StatCard
          label="Brüt P&L"
          value={formatUsd(fee.gross, { signed: true })}
          valueColor={fee.gross >= 0 ? "var(--color-success)" : "var(--color-danger)"}
          sub="maliyet öncesi"
        />
        {info.hasFunding ? (
          <StatCard
            label="Funding"
            value={formatUsd(-fee.funding, { signed: true })}
            valueColor={fee.funding > 0 ? "var(--color-warning)" : "var(--color-success)"}
            sub={fee.funding > 0 ? "ödedin" : "sana ödendi"}
          />
        ) : (
          <StatCard
            label="Ödenen fee"
            value={formatUsd(fee.fees)}
            valueColor="var(--color-warning)"
            sub={
              fee.feeRatio != null
                ? `brüt kârın %${Math.round(fee.feeRatio * 100)}'i`
                : "brüt zararda — oran yok"
            }
          />
        )}
      </div>

      <Section
        title="Seans × Çeyrek"
        hint="Pozisyonun açıldığı ana göre, ET. Renk yoğunluğu net P&L'i gösterir."
      >
        <QuarterMatrix
          cells={cells}
          maxAbs={maxAbs}
          cellHref={(session, quarter) => `/analytics/positions?session=${session}&quarter=${quarter}&source=${source}`}
        />
      </Section>

      <Section title="Sembol performansı" hint={`${symbolStats.length} enstrüman`}>
        <SymbolTable stats={symbolStats} />
      </Section>

      <Section
        title="Maliyet etkisi"
        hint={info.hasFunding ? "işlem komisyonu + perp funding" : undefined}
      >
        <CostBreakdown
          gross={fee.gross}
          fees={fee.fees}
          funding={info.hasFunding ? fee.funding : null}
          net={fee.net}
        />
      </Section>
    </>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-bg-border)" }}>
      <div className="px-4 py-2 flex items-baseline justify-between gap-3" style={{ background: "var(--color-bg-surface)" }}>
        <span className="text-xs font-semibold" style={{ color: "var(--color-text-secondary)" }}>{title}</span>
        {hint && <span className="text-xs text-right" style={{ color: "var(--color-text-muted)" }}>{hint}</span>}
      </div>
      <div className="p-2">{children}</div>
    </div>
  );
}

/** Brüt kârdan maliyetlerin ne kadarını götürdüğünü tek bakışta gösteren şerit. */
function CostBreakdown({
  gross,
  fees,
  funding,
  net,
}: {
  gross: number;
  fees: number;
  funding: number | null;
  net: number;
}) {
  const rows: { label: string; value: number; color: string }[] = [
    { label: "Brüt P&L", value: gross, color: gross >= 0 ? "var(--color-success)" : "var(--color-danger)" },
    { label: "İşlem fee", value: -fees, color: "var(--color-warning)" },
  ];
  if (funding !== null) {
    rows.push({
      label: "Funding",
      value: -funding,
      color: funding > 0 ? "var(--color-warning)" : "var(--color-success)",
    });
  }
  rows.push({ label: "Net P&L", value: net, color: net >= 0 ? "var(--color-success)" : "var(--color-danger)" });

  const span = Math.max(...rows.map((r) => Math.abs(r.value)), 1);

  return (
    <div className="px-2 py-1 space-y-2">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3">
          <span className="text-xs w-20 flex-shrink-0" style={{ color: "var(--color-text-muted)" }}>{r.label}</span>
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--color-bg-surface)" }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.min((Math.abs(r.value) / span) * 100, 100)}%`, background: r.color }}
            />
          </div>
          <span className="text-xs font-mono font-semibold w-24 text-right" style={{ color: r.color }}>
            {formatUsd(r.value, { signed: true })}
          </span>
        </div>
      ))}
    </div>
  );
}
