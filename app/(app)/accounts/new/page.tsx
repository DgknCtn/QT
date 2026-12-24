import { redirect } from "next/navigation";
import { loadBrokerAccounts } from "@/lib/funded/load-accounts";
import { createClient } from "@/lib/supabase/server";
import { AccountForm } from "../account-form";

export default async function NewAccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const brokerAccounts = await loadBrokerAccounts(user.id);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Yeni Funded Account</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>Prop firm hesabı ekle</p>
      </div>
      <div
        className="rounded-xl border p-6"
        style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}
      >
        <AccountForm brokerAccounts={brokerAccounts} />
      </div>
    </div>
  );
}
