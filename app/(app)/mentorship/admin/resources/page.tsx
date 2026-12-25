import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui-kit/button";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireMentor } from "../../access";
import { deleteResource, saveResource } from "../../actions";
import { BackLink, Card, Field, HTTPS_ONLY, List, RESOURCE_LABELS, ResourceIcon, iconAction } from "../../parts";

export default async function ResourcesAdminPage() {
  await requireMentor();
  const [resources, lessons] = await Promise.all([
    prisma.resource.findMany({ orderBy: { order: "asc" } }),
    prisma.lesson.findMany({
      orderBy: [{ chapter: { course: { order: "asc" } } }, { chapter: { order: "asc" } }, { order: "asc" }],
      select: { id: true, title: true, chapter: { select: { course: { select: { title: true } } } } },
    }),
  ]);
  const lessonTitle = new Map(lessons.map((l) => [l.id, l.title]));

  return (
    <Page>
      <BackLink href="/mentorship">Mentor paneli</BackLink>
      <PageHeader title="Kaynaklar" sub="Öğrencilerin açabileceği bağlantı ve dokümanlar" />

      <List title={`Eklediklerin (${resources.length})`} empty="Henüz kaynak yok. İlkini aşağıdan ekle.">
        {resources.map((r) => (
          <div key={r.id} className="flex items-center gap-3 px-4 py-3">
            <ResourceIcon type={r.type} />
            <span className="min-w-0 flex-1">
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-primary hover:underline">{r.title}</a>
              <span className="block text-xs text-muted">{[RESOURCE_LABELS[r.type], r.category, r.lessonId && lessonTitle.get(r.lessonId)].filter(Boolean).join(" · ")}</span>
            </span>
            <ConfirmButton question={`"${r.title}" silinsin mi?`} onConfirm={deleteResource.bind(null, r.id)} aria-label="Kaynağı sil" className={iconAction}><Trash2 size={14} aria-hidden="true" /></ConfirmButton>
          </div>
        ))}
      </List>

      <Card title="Yeni kaynak">
        <form action={saveResource} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Başlık"><input name="title" required maxLength={200} className="field-input" /></Field>
            <Field label="Tür">
              <select name="type" required defaultValue="LINK" className="field-input">
                {Object.entries(RESOURCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Bağlantı"><input name="url" type="url" required {...HTTPS_ONLY} placeholder="https://…" className="field-input" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Kategori" optional><input name="category" placeholder="Risk, Psikoloji…" className="field-input" /></Field>
            <Field label="Ders" optional>
              <select name="lessonId" className="field-input">
                <option value="">Genel kaynak</option>
                {lessons.map((l) => <option key={l.id} value={l.id}>{l.chapter.course.title}: {l.title}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Açıklama" optional><input name="description" className="field-input" /></Field>
          <Button type="submit" variant="primary"><Plus size={14} aria-hidden="true" /> Kaynağı ekle</Button>
        </form>
      </Card>
    </Page>
  );
}
