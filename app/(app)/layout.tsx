import { AppShell } from "@/components/app-shell";
import { isCurrentUserAdmin } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell isAdmin={await isCurrentUserAdmin()}>{children}</AppShell>;
}
