import { requireUserId } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { formatEt } from "@/lib/time/format";

/** Every imported position of the caller. Times are New York time. */
export async function GET() {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const rows = await prisma.brokerTrade.findMany({ where: { userId }, orderBy: { exitTime: "desc" } });
  const csv = toCsv(
    ["Source", "Account", "Instrument", "Direction", "Quantity", "Entry Price", "Exit Price", "Entry Time (ET)", "Exit Time (ET)",
      "Gross PnL", "Commission", "Fees", "Funding", "Net PnL", "Costs Incomplete", "Risk USD", "Session", "Note", "Chart"],
    rows.map((t) => [
      t.source, t.account, t.instrument, t.direction, t.quantity, t.entryPrice, t.exitPrice,
      formatEt(t.entryTime, "yyyy-MM-dd HH:mm:ss"), formatEt(t.exitTime, "yyyy-MM-dd HH:mm:ss"),
      t.grossPnl, t.commission, t.fees, t.fundingFee, t.netPnl, t.costDataIncomplete, t.riskUsd, t.session, t.journalNote, t.chartUrl,
    ])
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="positions_${formatEt(new Date(), "yyyy-MM-dd")}.csv"`,
    },
  });
}
