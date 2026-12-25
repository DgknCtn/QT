import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { SESSION_LABELS, TAG_LABELS, labelOf } from "@/lib/labels";
import { loadReviewQueue } from "@/lib/journal/load-review-queue";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Download, Plus, BookOpen } from "lucide-react";
import { formatDay } from "@/lib/time/format";
import { JournalFilters } from "./journal-filters";
import { journalFilterQuery, journalWhere, type JournalFilterValues } from "@/lib/journal/filters";
import { journalStats, rCoverage } from "@/lib/journal/stats";
import { ResultBadge, GradeBadge } from "@/components/ui-kit/badge";
import { formatUsd, formatR, gainColor } from "@/lib/money";

async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

const PAGE_SIZE = 50;

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<JournalFilterValues & { page?: string }>;
}) {
  const sp = await searchParams;
  const user = await getUser();
  if (!user) return null;

  const { page: pageParam, ...filters } = sp;
  const where = journalWhere(user.id, filters);

  // The figures cover every matching trade; only the list below is paged.
  const matching = await prisma.trade.findMany({
    where,
    select: { result: true, rResult: true, pnlCurrency: true },
  });
  const stats = journalStats(matching);
  const waiting = (await loadReviewQueue(user.id)).length;
  const totalPages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(Number(pageParam)) || 1), totalPages);

  const trades = await prisma.trade.findMany({
    where,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      date: true,
      instrument: true,
      direction: true,
      session: true,
      setupType: true,
      result: true,
      entryPrice: true,
      stopPrice: true,
      tp1: true,
      riskPercent: true,
      rResult: true,
      pnlPoints: true,
      pnlCurrency: true,
      processGrade: true,
      processScore: true,
      planFollowed: true,
      notes: true,
      tags: { select: { tag: { select: { name: true, category: true } } } },
    },
  });

  const query = journalFilterQuery(filters);
  const hasFilters = query !== "";
  const pageHref = (n: number) => `/journal?${query ? `${query}&` : ""}page=${n}`;

  return (
    <Page>
      <PageHeader title="Journal" sub="Kendi girdiğin işlemler">
          <a
            href={`/api/trades/export${query ? `?${query}` : ""}`}
            download
            title={`${matching.length} işlemi CSV olarak indir`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
            style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-muted)", background: "var(--color-bg-elevated)" }}
          >
            <Download size={12} /> CSV
          </a>
          <Link
            href="/journal/new"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: "var(--color-accent-strong)", color: "#fff" }}
          >
            <Plus size={12} /> İşlem ekle
          </Link>
      </PageHeader>

        <div className="flex gap-4">
          {[
            { label: "İşlem",    value: stats.count },
            { label: "Kazanma oranı", value: stats.winRate !== null ? `%${stats.winRate}` : "—" },
            { label: "Ortalama R",    value: stats.avgR?.toFixed(2) ?? "—", hint: rCoverage(stats) },
            { label: "Net P&L",  value: formatUsd(stats.netPnl, { decimals: 0, signed: true }) },
          ].map(({ label, value, hint }: { label: string; value: string | number; hint?: string }) => (
            <div key={label}>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{label}</p>
              <p className="text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>{value}</p>
              {hint && <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{hint}</p>}
            </div>
          ))}
        </div>

      {waiting > 0 && (
        <Link href="/journal/review" className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-accent)", color: "var(--color-text-primary)" }}>
          <span>{waiting} kart inceleme bekliyor</span>
          <span style={{ color: "var(--color-accent)" }}>İncele →</span>
        </Link>
      )}

      {/* Filters */}
      <JournalFilters initialValues={filters} />

      {hasFilters && (
        <div className="flex items-center gap-2 text-xs" style={{ color: "var(--color-text-muted)" }}>
          <span>{matching.length} sonuç bulundu</span>
          <Link href="/journal" style={{ color: "var(--color-accent)" }}>Filtreleri temizle →</Link>
        </div>
      )}

      {/* Trade list */}
      {trades.length === 0 ? (
        <div
          className="rounded-xl border flex flex-col items-center justify-center py-16 gap-3"
          style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}
        >
          <BookOpen size={32} style={{ color: "var(--color-text-muted)" }} />
          <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
            {hasFilters ? "Filtreye uyan işlem bulunamadı" : "Henüz işlem eklenmedi"}
          </p>
          {!hasFilters && (
            <Link href="/journal/new" className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "var(--color-accent-strong)", color: "#fff" }}>
              İlk işlemi ekle
            </Link>
          )}
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden divide-y divide-[var(--color-bg-border)]" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          {trades.map((trade) => {
            const mistakeTags = trade.tags.filter((tt) => tt.tag.category === "MISTAKE").map((tt) => tt.tag.name);
            const positiveTags = trade.tags.filter((tt) => tt.tag.category === "POSITIVE").map((tt) => tt.tag.name);
            return (
              <Link
                key={trade.id}
                href={`/journal/${trade.id}`}
                className="block px-4 py-3 hover-surface transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
                    <span className="text-xs font-medium w-12 whitespace-nowrap" style={{ color: "var(--color-text-muted)" }}>
                      {formatDay(trade.date, "d MMM")}
                    </span>
                    <span
                      className="text-sm font-bold"
                      style={{ color: trade.direction === "LONG" ? "var(--color-long)" : "var(--color-short)" }}
                    >
                      {trade.direction}
                    </span>
                    <span className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>
                      {trade.instrument}
                    </span>
                    <span className="text-xs max-md:basis-full" style={{ color: "var(--color-text-muted)" }}>
                      {[trade.session && labelOf(SESSION_LABELS, trade.session), trade.setupType].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <GradeBadge grade={trade.processGrade} />
                    {trade.rResult !== null && (
                      <span
                        className="text-sm font-bold tabular-nums"
                        style={{ color: gainColor(trade.rResult) }}
                      >
                        {formatR(trade.rResult, 1)}
                      </span>
                    )}
                    <ResultBadge result={trade.result} />
                  </div>
                </div>

                {(mistakeTags.length > 0 || positiveTags.length > 0) && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {mistakeTags.slice(0, 3).map((t) => (
                      <span key={t} className="text-xs px-1.5 py-0.5 rounded" style={{ background: "rgba(239,68,68,0.1)", color: "var(--color-danger)" }}>{labelOf(TAG_LABELS, t)}</span>
                    ))}
                    {positiveTags.slice(0, 2).map((t) => (
                      <span key={t} className="text-xs px-1.5 py-0.5 rounded" style={{ background: "rgba(52,201,126,0.1)", color: "var(--color-success)" }}>{labelOf(TAG_LABELS, t)}</span>
                    ))}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-2">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
              <ArrowLeft size={12} /> Önceki
            </Link>
          )}
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{page} / {totalPages}</span>
          {page < totalPages && (
            <Link href={pageHref(page + 1)} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
              Sonraki <ArrowRight size={12} />
            </Link>
          )}
        </div>
      )}
    </Page>
  );
}
