import Link from "next/link";
import { ArrowRight, BookOpen, ChevronRight, Clock, Lock } from "lucide-react";
import { Button } from "@/components/ui-kit/button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { formatEt } from "@/lib/time/format";
import { getMentorshipViewer } from "./access";
import { requestMenteeAccess } from "./actions";
import { MentorHome } from "./mentor-home";
import { LessonProgress, List, ResourceIcon } from "./parts";

function Notice({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: React.ReactNode }) {
  return (
    <Page width="narrow">
      <PageHeader title="Mentorship" />
      <div className="rounded-xl border px-6 py-10 text-center" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
        <Icon size={32} className="mx-auto mb-4 text-accent" aria-hidden="true" />
        <h2 className="mb-2 text-lg font-bold text-primary">{title}</h2>
        <div className="mx-auto max-w-sm space-y-5 text-sm text-muted">{children}</div>
      </div>
    </Page>
  );
}

export default async function MentorshipPage() {
  const { userId, isMentor, status } = await getMentorshipViewer();
  if (isMentor) return <MentorHome />;

  if (!status) {
    return (
      <Notice icon={BookOpen} title="Derslere katıl">
        <p>Dersleri ve kaynakları görmek için mentor onayı gerekiyor. Onaylanınca hangi dersleri bitirdiğini mentorun da görür.</p>
        <form action={requestMenteeAccess}><Button type="submit" variant="primary">Erişim iste</Button></form>
      </Notice>
    );
  }
  if (status === "PENDING") {
    return <Notice icon={Clock} title="Talebin iletildi"><p>Mentorun onaylayınca dersler burada açılacak.</p></Notice>;
  }
  if (status !== "ACTIVE") {
    return <Notice icon={Lock} title="Erişimin yok"><p>Mentorun şu an erişimini kapalı tutuyor. Yanlışlık olduğunu düşünüyorsan ona yaz.</p></Notice>;
  }

  const [courses, resources, notes] = await Promise.all([
    // Titles and a completion count only; lesson bodies can be long.
    prisma.course.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      select: {
        id: true, title: true, description: true,
        chapters: {
          orderBy: { order: "asc" },
          select: {
            title: true,
            lessons: {
              where: { isPublished: true },
              orderBy: { order: "asc" },
              select: { id: true, title: true, progress: { where: { userId }, select: { id: true } } },
            },
          },
        },
      },
    }),
    prisma.resource.findMany({ orderBy: { order: "asc" }, take: 6 }),
    prisma.mentorNote.findMany({ where: { menteeId: userId }, orderBy: { createdAt: "desc" } }),
  ]);

  const next = courses
    .flatMap((course) => course.chapters.flatMap((chapter) => chapter.lessons.map((lesson) => ({ course, chapter, lesson }))))
    .find(({ lesson }) => lesson.progress.length === 0);

  return (
    <Page>
      <PageHeader title="Mentorship" sub="Derslerin, kaynakların ve mentorunun notları" />

      {next && (
        <Link
          href={`/mentorship/courses/${next.course.id}/lessons/${next.lesson.id}`}
          className="flex items-center gap-4 rounded-xl border px-4 py-3 transition-colors hover-surface"
          style={{ borderColor: "var(--color-accent)", background: "var(--color-bg-elevated)" }}
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">Sıradaki dersin</p>
            <p className="truncate text-base font-semibold text-primary">{next.lesson.title}</p>
            <p className="truncate text-xs text-secondary">{next.course.title} · {next.chapter.title}</p>
          </div>
          <ArrowRight size={16} className="shrink-0 text-accent" aria-hidden="true" />
        </Link>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-primary">Kurslar</h2>
        {courses.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted" style={{ borderColor: "var(--color-bg-border)" }}>Henüz yayında kurs yok.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {courses.map((course) => {
              const lessons = course.chapters.flatMap((c) => c.lessons);
              return (
                <Link key={course.id} href={`/mentorship/courses/${course.id}`} className="flex flex-col gap-3 rounded-xl border p-4 transition-colors hover-surface"
                  style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
                  <span className="flex items-start justify-between gap-2 text-sm font-semibold text-primary">
                    {course.title}<ChevronRight size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                  </span>
                  {course.description && <p className="line-clamp-2 text-xs text-muted">{course.description}</p>}
                  <div className="mt-auto"><LessonProgress done={lessons.filter((l) => l.progress.length > 0).length} total={lessons.length} /></div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {notes.length > 0 && (
        <List title="Mentorunun notları" empty="">
          {notes.map((note) => (
            <div key={note.id} className="px-4 py-3">
              <p className="whitespace-pre-wrap text-sm text-primary">{note.content}</p>
              <p className="mt-1 text-xs text-muted">{formatEt(note.createdAt, "d MMMM yyyy")}</p>
            </div>
          ))}
        </List>
      )}

      {resources.length > 0 && (
        <List title="Kaynaklar" empty="" aside={<Link href="/mentorship/resources" className="text-xs text-accent">Tümü →</Link>}>
          {resources.map((r) => (
            <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 transition-colors hover-surface">
              <ResourceIcon type={r.type} />
              <span className="min-w-0 flex-1 truncate text-sm text-primary">{r.title}</span>
              {r.category && <span className="shrink-0 text-xs text-muted">{r.category}</span>}
            </a>
          ))}
        </List>
      )}
    </Page>
  );
}
