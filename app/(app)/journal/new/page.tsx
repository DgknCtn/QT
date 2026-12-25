import { PageHeader } from "@/components/ui-kit/page-header";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TradeForm } from "./trade-form";
import { formatEt } from "@/lib/time/format";

export default async function NewTradePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Load today's preps for linking
  const recentPreps = user
    ? await prisma.dailyPrep.findMany({
        where: { userId: user.id },
        orderBy: { date: "desc" },
        take: 5,
        select: { id: true, date: true, triad: true, htfBias: true, goNoGoStatus: true },
      }).catch(() => [])
    : [];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <PageHeader title="İşlem ekle" sub={formatEt(new Date(), "d MMMM yyyy, EEEE")} />
      <TradeForm userId={user!.id} recentPreps={recentPreps} />
    </div>
  );
}
