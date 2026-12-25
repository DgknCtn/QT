import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { SESSION_LABELS, labelOf } from "@/lib/labels";
import Link from "next/link";
import { Plus, ClipboardList, Trash2, Eye, Pencil, Copy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { deleteDailyPrep } from "./actions";
import { GoNoGoBadge } from "@/components/ui-kit/badge";

// Map'ler Session/Bias enum'larıyla birebir. (Eskiden enum'da olmayan
// NEW_YORK/OVERNIGHT ve BULLISH/BEARISH anahtarları vardı, gerçek değerler ise
// hiç eşleşmiyordu.) GO/NO-GO için ortak ui-kit rozeti kullanılıyor.
const BIAS_COLOR: Record<string, string> = {
  LONG: "var(--color-success)", SHORT: "var(--color-danger)", WAIT: "var(--color-warning)", NEUTRAL: "var(--color-text-muted)",
};

export default async function DailyPrepPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const preps = await prisma.dailyPrep.findMany({
    where: { userId: user.id },
    orderBy: { date: "desc" },
    select: {
      id: true,
      date: true,
      session: true,
      primaryInstrument: true,
      htfBias: true,
      goNoGoStatus: true,
      completionScore: true,
      isDraft: true,
    },
  });

  return (
    <Page>
      <PageHeader title="Hazırlık" sub={`${preps.length} kayıt`}>
          {preps.length > 0 && (
            <Link href="/daily-prep/new?from=last"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium"
              style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
              <Copy size={12} /> Sonuncuyu kopyala
            </Link>
          )}
          <Link href="/daily-prep/new"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: "var(--color-accent-strong)", color: "#fff" }}>
            <Plus size={12} /> Yeni hazırlık
          </Link>
      </PageHeader>

      {preps.length === 0 ? (
        <div className="rounded-xl border flex flex-col items-center justify-center py-16 gap-3"
          style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          <ClipboardList size={32} style={{ color: "var(--color-text-muted)" }} />
          <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Henüz prep yok</p>
          <Link href="/daily-prep/new"
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: "var(--color-accent-strong)", color: "#fff" }}>
            İlk prep&apos;i oluştur
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-bg-border)" }}>
          <table className="w-full text-sm max-md:block [&>tbody]:max-md:block [&>thead]:max-md:hidden">
            <thead>
              <tr style={{ background: "var(--color-bg-elevated)", borderBottom: "1px solid var(--color-bg-border)" }}>
                <th className="text-left px-4 py-2.5 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Tarih</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Seans</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Enstrüman</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Bias</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Go/No-Go</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Tamamlanma</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {preps.map((prep, idx) => {
                const biasColor = BIAS_COLOR[prep.htfBias] ?? "var(--color-text-muted)";
                // completionScore zaten 0-100; ×100 yapılınca "8000%" görünüyordu.
                const pct = Math.round(prep.completionScore);
                return (
                  <tr key={prep.id}
                    // On phones the row becomes a card: day and decision first, plan below.
                    className="max-md:flex max-md:flex-wrap max-md:items-center max-md:px-4 max-md:py-2"
                    style={{ borderTop: idx > 0 ? "1px solid var(--color-bg-border)" : undefined, background: "var(--color-bg-elevated)" }}>
                    <td className="px-4 py-3 max-md:order-1 max-md:p-0 max-md:basis-[72%]">
                      <div className="flex items-center gap-2">
                        <Link href={`/daily-prep/${prep.id}`} className="whitespace-nowrap hover:underline" style={{ color: "var(--color-text-primary)" }}>
                          {new Date(prep.date).toLocaleDateString("tr-TR", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" })}
                        </Link>
                        {prep.isDraft && (
                          <span className="text-xs px-1.5 py-0.5 rounded"
                            style={{ color: "var(--color-warning)", background: "rgba(245,158,11,0.1)" }}>Taslak</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap max-md:order-5 max-md:px-2" style={{ color: "var(--color-text-muted)" }}>
                      {labelOf(SESSION_LABELS, prep.session)}
                    </td>
                    <td className="px-4 py-3 font-medium max-md:order-3 max-md:pl-0 max-md:pr-2" style={{ color: "var(--color-text-primary)" }}>
                      {prep.primaryInstrument}
                    </td>
                    <td className="px-4 py-3 max-md:order-4 max-md:px-2">
                      <span className="text-xs font-semibold" style={{ color: biasColor }}>
                        {prep.htfBias}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-md:order-2 max-md:p-0 max-md:basis-[28%] max-md:text-right">
                      <GoNoGoBadge status={prep.goNoGoStatus} fallback="—" />
                    </td>
                    <td className="px-4 py-3 max-md:hidden">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--color-bg-border)" }}>
                          <div className="h-full rounded-full"
                            style={{ width: `${pct}%`, background: pct >= 80 ? "var(--color-success)" : pct >= 50 ? "var(--color-warning)" : "var(--color-accent-strong)" }} />
                        </div>
                        <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>%{pct}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 max-md:order-6 max-md:ml-auto max-md:p-0">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/daily-prep/${prep.id}`}
                          className="p-1.5 rounded transition-colors"
                          style={{ color: "var(--color-text-muted)" }}
                          title="Görüntüle">
                          <Eye size={14} />
                        </Link>
                        <Link href={`/daily-prep/${prep.id}/edit`}
                          className="p-1.5 rounded transition-colors"
                          style={{ color: "var(--color-text-muted)" }}
                          title="Düzenle">
                          <Pencil size={14} />
                        </Link>
                        <ConfirmButton
                          question="Hazırlık silinsin mi?"
                          detail="Bağlı işlemlerin silinmez. Geri alınamaz."
                          onConfirm={deleteDailyPrep.bind(null, prep.id)}
                          className="p-1.5 rounded transition-colors hover:text-red-500"
                          style={{ color: "var(--color-text-muted)" }}
                          title="Sil"
                        >
                          <Trash2 size={14} />
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
