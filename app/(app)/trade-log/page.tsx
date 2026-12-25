import { ArrowLeft, ArrowRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { BrokerStats } from "@/components/broker-log/broker-stats";
import { ImportHistory } from "@/components/broker-log/import-history";
import { Money } from "@/components/ui-kit/money";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { BROKER_SOURCES, findSource, tradeListHref, type BrokerSource } from "@/lib/broker/sources";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { formatDay } from "@/lib/time/format";
import { tradingDayKey } from "@/lib/time/trading-day";
import { ImportMenu } from "./import-menu";
import { ImportUploader } from "./import-uploader";
import { TradeRow } from "./trade-row";

const PAGE_SIZE = 100;
const SOURCES = Object.values(BROKER_SOURCES);

/** Every imported position, or one exchange's with its results on top. */
export default async function TradeLogPage({ searchParams }: { searchParams: Promise<{ page?: string; source?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const info = findSource(sp.source);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [bySource, trades] = await Promise.all([
    prisma.brokerTrade.groupBy({ by: ["source"], where: { userId: user.id }, _count: { _all: true }, _sum: { netPnl: true } }),
    prisma.brokerTrade.findMany({
      where: { userId: user.id, ...(info && { source: info.source }) },
      orderBy: { entryTime: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const count = (source?: BrokerSource) => bySource.filter((s) => !source || s.source === source).reduce((n, s) => n + s._count._all, 0);
  const total = count(info?.source);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const groups = new Map<string, typeof trades>();
  for (const t of trades) {
    const key = tradingDayKey(t.entryTime);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(t);
  }

  const chips: { label: string; source?: BrokerSource }[] = [{ label: "Tümü" }, ...SOURCES.map((s) => ({ label: s.label, source: s.source }))];

  return (
    <Page width="wide">
      <PageHeader title="İşlemler" sub={`${total} pozisyon${info ? ` · ${info.label}` : ""}`}>
        {info ? <ImportUploader key={info.source} source={info.source} /> : <ImportMenu />}
      </PageHeader>

      <nav aria-label="Borsa" className="flex flex-wrap gap-1.5">
        {chips.map((c) => {
          const active = c.source === info?.source;
          return (
            <Link
              key={c.label}
              href={tradeListHref(c.source)}
              aria-current={active ? "page" : undefined}
              className="flex items-center px-3 py-1.5 max-md:min-h-11 rounded-lg text-xs font-medium border transition-colors"
              style={{
                background: active ? "var(--color-accent-strong)" : "var(--color-bg-elevated)",
                borderColor: active ? "var(--color-accent)" : "var(--color-bg-border)",
                color: active ? "#fff" : "var(--color-text-secondary)",
              }}
            >
              {c.label} ({count(c.source)})
            </Link>
          );
        })}
      </nav>

      <ImportHistory userId={user.id} sources={info ? [info.source] : SOURCES.map((s) => s.source)} />

      {total === 0 ? (
        <div className="card flex flex-col items-center justify-center py-20 px-4 gap-3 text-center text-muted">
          <ListChecks size={32} aria-hidden="true" />
          <p className="text-sm">Henüz {info ? `${info.label} pozisyonu` : "pozisyon"} yüklemedin</p>
          <p className="text-xs max-w-sm">{info ? `CSV'yi buradan indir: ${info.exportHint}` : "CSV yükle'ye bas ve borsanı seç."}</p>
        </div>
      ) : (
        <>
          {info ? <BrokerStats userId={user.id} source={info.source} /> : (
            <div className="card px-4 py-3 text-sm flex flex-wrap gap-x-6 gap-y-1">
              {bySource.map((s) => (
                <span key={s.source} className="text-secondary">
                  {findSource(s.source)?.label ?? s.source}: <Money value={s._sum.netPnl} />
                </span>
              ))}
            </div>
          )}

          <div className="space-y-4">
            {[...groups.entries()].map(([day, dayTrades]) => (
              <div key={day} className="rounded-xl border overflow-hidden" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
                <div className="flex items-center justify-between px-4 py-2" style={{ background: "var(--color-bg-surface)" }}>
                  <span className="text-xs font-medium text-secondary">
                    {formatDay(day, "EEEE, d MMMM yyyy")} · {dayTrades.length} pozisyon
                  </span>
                  <span className="text-xs font-mono font-semibold">
                    <Money value={dayTrades.reduce((sum, t) => sum + (t.netPnl ?? 0), 0)} />
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs md:table-fixed md:min-w-[760px] max-md:block [&>tbody]:max-md:block [&>thead]:max-md:hidden">
                    <thead>
                      <tr className="text-muted">
                        <th className="text-left px-4 py-2 w-24">Saat</th>
                        <th className="text-left px-3 py-2">Sembol</th>
                        <th className="text-left px-3 py-2 w-20">Yön</th>
                        <th className="text-left px-3 py-2 w-28">Çeyrek</th>
                        <th className="text-right px-3 py-2 w-24">{info?.quantityLabel ?? "Miktar"}</th>
                        <th className="text-right px-3 py-2 w-28">Giriş</th>
                        <th className="text-right px-3 py-2 w-28">Çıkış</th>
                        <th className="text-right px-3 py-2 w-28">Net P&L</th>
                        <th className="px-3 py-2 w-12"><span className="sr-only">Sil</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayTrades.map((t) => (
                        <TradeRow key={t.id} trade={t} showQuarter sourceLabel={info ? undefined : findSource(t.source)?.label ?? t.source} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-2 text-xs">
              {page > 1 ? <PageLink href={tradeListHref(info?.source, page - 1)}><ArrowLeft size={12} aria-hidden="true" /> Önceki</PageLink> : <span />}
              <span className="text-muted">{page} / {totalPages}</span>
              {page < totalPages ? <PageLink href={tradeListHref(info?.source, page + 1)}>Sonraki <ArrowRight size={12} aria-hidden="true" /></PageLink> : <span />}
            </div>
          )}
        </>
      )}
    </Page>
  );
}

function PageLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="flex items-center gap-1 px-3 py-1.5 max-md:min-h-11 rounded-lg border border-app text-secondary">{children}</Link>;
}
