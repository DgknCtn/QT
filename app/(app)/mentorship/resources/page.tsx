import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireStudentOrMentor } from "../access";
import { BackLink } from "../parts";
import { ResourcesBrowser } from "./resources-browser";

export default async function ResourcesPage() {
  await requireStudentOrMentor();
  const resources = await prisma.resource.findMany({
    orderBy: { order: "asc" },
    select: { id: true, title: true, description: true, type: true, url: true, category: true },
  });
  return (
    <Page>
      <BackLink href="/mentorship">Mentorship</BackLink>
      <PageHeader title="Kaynaklar" sub={`${resources.length} kaynak`} />
      {resources.length === 0 ? <p className="text-sm text-muted">Henüz kaynak eklenmedi.</p> : <ResourcesBrowser resources={resources} />}
    </Page>
  );
}
