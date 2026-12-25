import { DeleteBrokerTradeButton } from "../delete-button";
import { ZonedTime } from "@/components/zoned-time";
import { formatEt } from "@/lib/time/format";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { ArrowLeft } from "lucide-react";
import { TradeDetailForm } from "./trade-detail-form";
import { JournalLink } from "./journal-link";
import { formatUsd } from "@/lib/money";

export default async function BrokerTradeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const trade = await prisma.brokerTrade.findFirst({
    where: { id, userId: user.id },
    include: {
      // Bagli plan: setup ve tarih, pozisyonun yaninda gorunsun.
      trade: { select: { id: true, date: true, instrument: true, setupType: true } },
    },
  });
  if (!trade) notFound();

  const netPnl = trade.netPnl ?? 0;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/trade-log" aria-label="İşlem kayıtlarına dön" className="p-1.5 rounded-lg" style={{ color: "var(--color-text-muted)" }}>
          <ArrowLeft size={16} aria-hidden="true" />
        </Link>
        <div>
          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            {formatEt(trade.entryTime, "d MMMM yyyy, EEEE")}
          </p>
          <h2 className="text-base font-semibold" style={{ color: "var(--color-text-primary)" }}>
            {trade.instrument} · {trade.direction}
          </h2>
        </div>
        <span className="ml-auto"><DeleteBrokerTradeButton id={trade.id} leave /></span>
      </div>

      <div className="rounded-xl border p-5" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Net P&L</p>
            <p className="text-3xl font-black" style={{ color: netPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
              {formatUsd(netPnl, { signed: true })}
            </p>
          </div>
          <div className="text-right text-xs" style={{ color: "var(--color-text-muted)" }}>
            <p><ZonedTime at={trade.entryTime} pattern="HH:mm:ss" /> → <ZonedTime at={trade.exitTime} pattern="HH:mm:ss" /></p>
            <p>{trade.account ?? "—"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <p style={{ color: "var(--color-text-muted)" }}>Adet</p>
            <p className="font-mono font-semibold" style={{ color: "var(--color-text-primary)" }}>{trade.quantity}</p>
          </div>
          <div>
            <p style={{ color: "var(--color-text-muted)" }}>Giriş</p>
            <p className="font-mono font-semibold" style={{ color: "var(--color-text-primary)" }}>{trade.entryPrice}</p>
          </div>
          <div>
            <p style={{ color: "var(--color-text-muted)" }}>Çıkış</p>
            <p className="font-mono font-semibold" style={{ color: "var(--color-text-primary)" }}>{trade.exitPrice}</p>
          </div>
          <div>
            <p style={{ color: "var(--color-text-muted)" }}>Komisyon</p>
            <p className="font-mono font-semibold" style={{ color: "var(--color-text-primary)" }}>
              {formatUsd((trade.commission ?? 0) + (trade.fees ?? 0))}
            </p>
          </div>
        </div>
      </div>

      <JournalLink brokerTradeId={trade.id} linked={trade.trade} />

      <TradeDetailForm
        tradeId={trade.id}
        netPnl={netPnl}
        riskUsd={trade.riskUsd}
        journalNote={trade.journalNote}
        chartUrl={trade.chartUrl}
      />
    </div>
  );
}
