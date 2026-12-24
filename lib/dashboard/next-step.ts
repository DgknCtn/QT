import type { GuardStatus } from "@/lib/risk/guard";

export type DaySnapshot = {
  guardStatus: GuardStatus;
  prep: { id: string; decision: string | null } | null;
  /** Cards in the review queue. */
  waiting: number;
};

export type NextStep = { title: string; detail: string; href: string | null };

/** The one thing to do now. What protects money comes before what records it. */
export function nextStep({ guardStatus, prep, waiting }: DaySnapshot): NextStep {
  const review = `${waiting} kart inceleme bekliyor`;
  if (guardStatus === "STOPPED") {
    return waiting > 0
      ? { title: "Bugün bitti", detail: `Yeni işlem yok. ${review}.`, href: "/journal/review" }
      : { title: "Bugün bitti", detail: "Risk Guard günü kapattı. Yeni işlem yok.", href: null };
  }
  if (guardStatus === "ERROR")
    return { title: "Risk verisi alınamadı", detail: "Bugünkü riskin bilinmiyor. İşlem açmadan sayfayı yenile.", href: "/dashboard" };
  if (guardStatus === "STALE")
    return { title: "Veri bayat, CSV yükle", detail: "Risk Guard bugünkü işlemlerini görmüyor.", href: "/trade-log" };
  if (!prep)
    return { title: "Hazırlık yok, başla", detail: "Hızlı hazırlık iki dakikadan kısa sürer.", href: "/daily-prep/new" };
  if (!prep.decision)
    return { title: "Hazırlığın yarım, kararı ver", detail: "GO, WAIT veya NO-GO seçilmedi.", href: `/daily-prep/${prep.id}/edit` };
  if (waiting > 0)
    return { title: review, detail: "Kart başına üç seçim yeter.", href: "/journal/review" };
  if (prep.decision === "GO")
    return { title: "Plan hazır: GO", detail: "Planındaki giriş, stop ve riske sadık kal.", href: `/daily-prep/${prep.id}` };
  if (prep.decision === "WAIT")
    return { title: "Kararın WAIT", detail: "Koşullar oluşursa kararı güncelle.", href: `/daily-prep/${prep.id}/edit` };
  return { title: "Bugün bitti", detail: "Bugünkü planında yeni işlem yok.", href: `/daily-prep/${prep.id}` };
}
