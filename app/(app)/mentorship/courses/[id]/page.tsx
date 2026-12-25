import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireStudentOrMentor } from "../../access";
import { BackLink, Card, LessonProgress, List, Pill } from "../../parts";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId, isMentor } = await requireStudentOrMentor();
  // The mentor sees drafts too, to check them before publishing.
  const visible = isMentor ? {} : { isPublished: true };

  const course = await prisma.course.findUnique({
    where: { id, ...visible },
    include: {
      chapters: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            where: visible,
            orderBy: { order: "asc" },
            select: { id: true, title: true, isPublished: true, progress: { where: { userId }, select: { id: true } } },
          },
        },
      },
    },
  });
  if (!course) notFound();
  const lessons = course.chapters.flatMap((c) => c.lessons);

  return (
    <Page>
      <BackLink href={isMentor ? `/mentorship/admin/courses/${id}` : "/mentorship"}>{isMentor ? "Kursu düzenle" : "Mentorship"}</BackLink>
      <PageHeader title={course.title} sub={course.description}>
        {!course.isPublished && <Pill tone="wait">Taslak</Pill>}
      </PageHeader>
      {!isMentor && <Card><LessonProgress done={lessons.filter((l) => l.progress.length > 0).length} total={lessons.length} /></Card>}

      {course.chapters.map((chapter) => (
        <List key={chapter.id} title={chapter.title} empty="Bu bölümde henüz ders yok.">
          {chapter.lessons.map((lesson) => (
            <Link key={lesson.id} href={`/mentorship/courses/${id}/lessons/${lesson.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover-surface">
              {lesson.progress.length > 0
                ? <CheckCircle2 size={16} className="shrink-0" style={{ color: "var(--color-success)" }} aria-label="Tamamlandı" />
                : <Circle size={16} className="shrink-0 text-muted" aria-hidden="true" />}
              <span className="min-w-0 flex-1 text-sm text-primary">{lesson.title}</span>
              {!lesson.isPublished && <Pill tone="wait">Taslak</Pill>}
            </Link>
          ))}
        </List>
      ))}
      {course.chapters.length === 0 && <p className="text-sm text-muted">Bu kursta henüz bölüm yok.</p>}
    </Page>
  );
}
