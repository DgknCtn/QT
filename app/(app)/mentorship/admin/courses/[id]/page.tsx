import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui-kit/button";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireMentor } from "../../../access";
import { deleteChapter, deleteLesson, saveChapter, saveCourse, toggleCoursePublished } from "../../../actions";
import { BackLink, Card, Field, List, Pill, iconAction, smallAction } from "../../../parts";

export default async function CourseEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireMentor();
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      chapters: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" }, select: { id: true, title: true, isPublished: true } } },
      },
    },
  });
  if (!course) notFound();

  return (
    <Page>
      <BackLink href="/mentorship/admin/courses">Kurslar</BackLink>
      <PageHeader title={course.title} sub={course.isPublished ? "Öğrenciler görüyor" : "Taslak: öğrenciler görmüyor"}>
        <Link href={`/mentorship/courses/${id}`} className={smallAction}><Eye size={12} aria-hidden="true" /> Önizle</Link>
        <form action={toggleCoursePublished.bind(null, id, course.isPublished)}>
          <Button type="submit" variant={course.isPublished ? "secondary" : "primary"} className="px-3 py-1.5 text-xs">{course.isPublished ? "Yayından al" : "Yayınla"}</Button>
        </form>
      </PageHeader>

      {course.chapters.map((chapter) => (
        <List
          key={chapter.id}
          title={chapter.title}
          empty="Bu bölümde henüz ders yok."
          aside={
            <span className="flex shrink-0 items-center gap-2">
              <Link href={`/mentorship/admin/courses/${id}/lessons/new?chapterId=${chapter.id}`} className={smallAction}><Plus size={12} aria-hidden="true" /> Ders ekle</Link>
              <ConfirmButton question={`"${chapter.title}" silinsin mi?`} detail="İçindeki dersler ve öğrencilerin o derslerdeki ilerlemesi de silinir. Geri alınamaz." onConfirm={deleteChapter.bind(null, chapter.id, id)} aria-label="Bölümü sil" className={iconAction}>
                <Trash2 size={14} aria-hidden="true" />
              </ConfirmButton>
            </span>
          }
        >
          {chapter.lessons.map((lesson) => (
            <div key={lesson.id} className="flex items-center gap-3 px-4 py-2.5">
              <Link href={`/mentorship/admin/courses/${id}/lessons/${lesson.id}`} className="min-w-0 flex-1 text-sm text-primary hover:underline">{lesson.title}</Link>
              {!lesson.isPublished && <Pill tone="wait">Taslak</Pill>}
              <ConfirmButton question={`"${lesson.title}" silinsin mi?`} detail="Öğrencilerin bu dersteki ilerlemesi de silinir. Geri alınamaz." onConfirm={deleteLesson.bind(null, lesson.id, id)} aria-label="Dersi sil" className={iconAction}>
                <Trash2 size={14} aria-hidden="true" />
              </ConfirmButton>
            </div>
          ))}
        </List>
      ))}

      <Card title="Bölüm ekle">
        <form action={saveChapter} className="flex gap-2">
          <input type="hidden" name="courseId" value={id} />
          <input aria-label="Bölüm başlığı" name="title" required maxLength={200} placeholder={course.chapters.length === 0 ? "İlk bölümün başlığı" : "Bölüm başlığı"} className="field-input min-w-0 flex-1" />
          <Button type="submit" className="shrink-0"><Plus size={14} aria-hidden="true" /> Ekle</Button>
        </form>
      </Card>

      <Card title="Kurs bilgileri">
        <form action={saveCourse} className="space-y-3">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="isPublished" value={String(course.isPublished)} />
          <Field label="Başlık"><input name="title" required maxLength={200} defaultValue={course.title} className="field-input" /></Field>
          <Field label="Açıklama" optional><input name="description" defaultValue={course.description ?? ""} className="field-input" /></Field>
          <Button type="submit">Bilgileri kaydet</Button>
        </form>
      </Card>
    </Page>
  );
}
