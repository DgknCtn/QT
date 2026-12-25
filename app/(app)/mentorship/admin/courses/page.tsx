import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui-kit/button";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireMentor } from "../../access";
import { deleteCourse, saveCourse, toggleCoursePublished } from "../../actions";
import { BackLink, Card, Field, List, Pill, iconAction, smallAction } from "../../parts";

export default async function CoursesPage() {
  await requireMentor();
  const courses = await prisma.course.findMany({
    orderBy: { order: "asc" },
    include: { chapters: { select: { _count: { select: { lessons: true } } } } },
  });

  return (
    <Page>
      <BackLink href="/mentorship">Mentor paneli</BackLink>
      <PageHeader title="Kurslar" sub="Yeni kurs taslak olarak açılır; hazır olunca yayınla" />

      <List title={`Kursların (${courses.length})`} empty="Henüz kurs yok. İlkini aşağıdan ekle.">
        {courses.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
            <Link href={`/mentorship/admin/courses/${c.id}`} className="min-w-0 flex-1 basis-56 hover:underline">
              <span className="block text-sm font-semibold text-primary">{c.title}</span>
              <span className="block text-xs text-muted">{c.chapters.length} bölüm · {c.chapters.reduce((n, ch) => n + ch._count.lessons, 0)} ders</span>
            </Link>
            <Pill tone={c.isPublished ? "good" : "wait"}>{c.isPublished ? "Yayında" : "Taslak"}</Pill>
            <div className="flex items-center gap-2">
              <Link href={`/mentorship/admin/courses/${c.id}`} className={smallAction}>Düzenle</Link>
              <form action={toggleCoursePublished.bind(null, c.id, c.isPublished)}>
                <button type="submit" className={smallAction}>{c.isPublished ? "Yayından al" : "Yayınla"}</button>
              </form>
              <ConfirmButton question={`"${c.title}" silinsin mi?`} detail="Bütün bölümleri, dersleri ve öğrencilerin bu kurstaki ilerlemesi de silinir. Geri alınamaz." onConfirm={deleteCourse.bind(null, c.id)} aria-label="Kursu sil" className={iconAction}>
                <Trash2 size={14} aria-hidden="true" />
              </ConfirmButton>
            </div>
          </div>
        ))}
      </List>

      <Card title="Yeni kurs">
        <form action={saveCourse} className="space-y-3">
          <Field label="Başlık"><input name="title" required maxLength={200} className="field-input" /></Field>
          <Field label="Açıklama" optional><input name="description" className="field-input" /></Field>
          <Button type="submit" variant="primary"><Plus size={14} aria-hidden="true" /> Kursu ekle</Button>
        </form>
      </Card>
    </Page>
  );
}
