import Link from "next/link";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { formatEt } from "@/lib/time/format";
import { requireMentor } from "../../access";
import { BackLink, List } from "../../parts";
import { AccessButtons } from "../access-buttons";

const GROUPS = [
  { status: "PENDING", title: "Onay bekleyenler", empty: "Bekleyen istek yok." },
  { status: "ACTIVE", title: "Aktif öğrenciler", empty: "Henüz aktif öğrenci yok." },
  { status: "REJECTED", title: "Erişimi olmayanlar", empty: "" },
];

export default async function StudentsPage() {
  await requireMentor();
  const profiles = await prisma.menteeProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: { select: { email: true, name: true } } },
  });

  return (
    <Page>
      <BackLink href="/mentorship">Mentor paneli</BackLink>
      <PageHeader title="Öğrenciler" sub="Derslere kimin girebileceğini buradan yönet" />
      {GROUPS.map(({ status, title, empty }) => {
        const items = profiles.filter((p) => p.status === status);
        if (items.length === 0 && !empty) return null;
        return (
          <List key={status} title={`${title} (${items.length})`} empty={empty}>
            {items.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Link href={`/mentorship/admin/mentees/${p.userId}`} className="min-w-0 hover:underline">
                  <span className="block truncate text-sm font-medium text-primary">{p.user.name || p.user.email}</span>
                  <span className="block truncate text-xs text-muted">{p.user.name && `${p.user.email} · `}{formatEt(p.createdAt, "d MMM yyyy")}</span>
                </Link>
                <AccessButtons userId={p.userId} status={status} />
              </div>
            ))}
          </List>
        );
      })}
    </Page>
  );
}
