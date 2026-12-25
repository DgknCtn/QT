"use client";

import { SESSION_LABELS, labelOf } from "@/lib/labels";
import Link from "next/link";
import { ApproxMark } from "@/components/broker-log/approx-mark";
import { useRouter } from "next/navigation";
import { ZonedTime } from "@/components/zoned-time";
import { Link2, Link2Off } from "lucide-react";
import { DeleteBrokerTradeButton } from "./delete-button";
import { formatUsd } from "@/lib/money";

type Row = {
  id: string;
  entryTime: Date;
  instrument: string;
  direction: string;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  netPnl: number | null;
  costDataIncomplete?: boolean;
  session?: string | null;
  quarter90?: string | null;
  /** Bagli journal kaydinin id'si; yoksa pozisyon plansiz gerceklesmis. */
  tradeId?: string | null;
};

/** `showQuarter` yalnızca QT çeyreği doldurulan kaynaklarda (Binance) anlamlı. */
export function TradeRow({ trade, showQuarter = false, day, sourceLabel }: { trade: Row; showQuarter?: boolean; /** Shown where exchanges are mixed. */ sourceLabel?: string; /** Shown first where the list is not grouped by day. */ day?: string }) {
  const router = useRouter();

  return (
    <tr
      // On phones the row becomes a card: what and how much first, details below.
      className="border-t cursor-pointer transition-colors hover:brightness-110 max-md:flex max-md:flex-wrap max-md:items-center max-md:py-1"
      style={{ borderColor: "var(--color-bg-border)" }}
      onClick={() => router.push(`/trade-log/${trade.id}`)}
    >
      {day && <td className="max-md:order-5 px-4 py-2 whitespace-nowrap" style={{ color: "var(--color-text-muted)" }}>{day}</td>}
      <td className="whitespace-nowrap max-md:order-5 max-md:pr-1 px-4 py-2 font-mono" style={{ color: "var(--color-text-muted)" }}>
        <ZonedTime at={trade.entryTime} />
      </td>
      <td className="max-md:order-1 max-md:pl-4 max-md:text-sm max-md:min-w-0 max-md:max-w-[52%] truncate px-3 py-2 font-medium" style={{ color: "var(--color-text-primary)" }}>
        <Link href={`/trade-log/${trade.id}`} onClick={(e) => e.stopPropagation()}>{trade.instrument}</Link>
        {/* Plana bagli mi: eslesmemis pozisyonlar bir bakista gorunsun,
            cunku analiz ancak baglanmis olanlar uzerinden anlam tasiyor. */}
        {trade.tradeId ? (
          <Link2 size={12} className="inline ml-1.5 align-middle" style={{ color: "var(--color-success)" }} aria-label="journal kaydına bağlı" />
        ) : (
          <Link2Off size={12} className="inline ml-1.5 align-middle" style={{ color: "var(--color-text-muted)" }} aria-label="journal kaydına bağlı değil" />
        )}
        {sourceLabel && <span className="ml-1.5 font-normal text-muted">{sourceLabel}</span>}
      </td>
      <td className="max-md:order-2 max-md:px-1 px-3 py-2" style={{ color: trade.direction === "LONG" ? "var(--color-long)" : "var(--color-short)" }}>{trade.direction}</td>
      {showQuarter && (
        <td className="max-md:order-6 max-md:px-1 px-3 py-2 whitespace-nowrap" style={{ color: "var(--color-text-muted)" }}>
          {trade.session ? `${labelOf(SESSION_LABELS, trade.session)} · ${trade.quarter90 ?? ""}` : "—"}
        </td>
      )}
      <td className="max-md:hidden px-3 py-2 text-right" style={{ color: "var(--color-text-secondary)" }}>{trade.quantity}</td>
      <td className="max-md:order-7 max-md:ml-auto max-md:pr-0 px-3 py-2 text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{trade.entryPrice}</td>
      <td className="max-md:order-8 max-md:pl-0 max-md:before:content-['→'] max-md:before:px-1 px-3 py-2 text-right font-mono" style={{ color: "var(--color-text-secondary)" }}>{trade.exitPrice}</td>
      <td className="whitespace-nowrap max-md:order-3 max-md:ml-auto max-md:text-sm px-3 py-2 text-right font-mono font-semibold" style={{ color: trade.netPnl == null ? "var(--color-text-muted)" : trade.netPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
        {formatUsd(trade.netPnl, { signed: true })}
        {trade.costDataIncomplete && trade.netPnl != null && <ApproxMark />}
      </td>
      <td aria-hidden="true" className="hidden max-md:block max-md:order-4 basis-full p-0" />
      <td className="max-md:hidden px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
        <DeleteBrokerTradeButton id={trade.id} />
      </td>
    </tr>
  );
}
