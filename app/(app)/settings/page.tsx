import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { SettingsForm } from "./settings-form";
import { DataCard } from "./data-card";
import { RiskLimitsForm } from "./risk-limits-form";
import { NotificationSettings } from "./notification-settings";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const saved = user
    ? await prisma.user.findUnique({
        where: { id: user.id },
        select: { dailyLossLimitUsd: true, maxConsecutiveLosses: true, maxRiskPerTrade: true, name: true, timezone: true, preferredSessions: true },
      })
    : null;

  return (
    <Page width="narrow">
      <PageHeader title="Ayarlar" />
      <SettingsForm
        initialName={saved?.name ?? ""}
        initialEmail={user?.email ?? ""}
        initialTimezone={saved?.timezone ?? "America/New_York"}
        initialSessions={saved?.preferredSessions ?? ["NY_AM"]}
        initialMaxRisk={saved?.maxRiskPerTrade ?? 1.0}
      />
      <RiskLimitsForm
        initialDailyLoss={saved?.dailyLossLimitUsd ?? 0}
        initialMaxStreak={saved?.maxConsecutiveLosses ?? 0}
      />
      <NotificationSettings />
      <DataCard />
    </Page>
  );
}
