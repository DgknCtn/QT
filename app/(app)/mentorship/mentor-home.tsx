import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireMentor } from "./access";
import { LessonProgress, List } from "./parts";

const QUIET_DAYS = 7;

/** What the mentor sees at /mentorship. */
export async function MentorHome() {
  await requireMentor();
  const [pending, courses, resources, lessons, students] = await Promise.all([
    prisma.menteeProfile.count({ where: { status: "PENDING" } }),
    prisma.course.count(),
    prisma.resource.count(),
    prisma.lesson.count({ where: publishedLesson }),
    prisma.menteeProfile.findMany({
      where: { status: "ACTIVE" },
      select: {
        userId: true,
        user: { select: { email: true, name: true } },
        progress: { where: { lesson: publishedLesson }, select: { completedAt: true }, orderBy: { completedAt: "desc" } },
      },
    }),
  ]);
  // Rendered once per request, so the clock is stable within it.
  // eslint-disable-next-line react-hooks/purity
  const quietSince = Date.now() - QUIET_DAYS * 86_400_000;

  const sections = [
    { href: "/mentorship/admin/mentees", label: "Öğrenciler", value: students.length, note: pending > 0 ? `${pending} onay bekliyor` : "aktif" },
    { href: "/mentorship/admin/courses", label: "Kurslar", value: courses, note: `${lessons} ders yayında` },
    { href: "/mentorship/admin/resources", label: "Kaynaklar", value: resources, note: "bağlantı ve doküman" },
  ];

  return (
    <Page>
      <PageHeader title="Mentorship" sub="Mentor paneli" />

      {pending > 0 && (
        <Link href="/mentorship/admin/mentees" className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors hover-surface"
          style={{ borderColor: "var(--color-accent)", background: "var(--color-bg-elevated)" }}>
          <span className="text-primary">{pending} kişi onayını bekliyor</span><span className="shrink-0 text-accent">Bak →</span>
        </Link>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="flex items-center justify-between rounded-xl border p-4 transition-colors hover-surface"
            style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
            <span>
              <span className="block text-xs text-muted">{s.label}</span>
              <span className="block text-2xl font-bold text-primary">{s.value}</span>
              <span className="block text-xs text-muted">{s.note}</span>
            </span>
            <ChevronRight size={16} className="text-muted" aria-hidden="true" />
          </Link>
        ))}
      </div>

      <List title="Öğrencilerin ilerlemesi" empty="Henüz aktif öğrencin yok. İstek gelince burada haber verilir.">
        {students.map((s) => {
          const last = s.progress[0]?.completedAt;
          return (
            <Link key={s.userId} href={`/mentorship/admin/mentees/${s.userId}`} className="grid items-center gap-x-6 gap-y-2 px-4 py-3 transition-colors hover-surface sm:grid-cols-2">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-primary">{s.user.name || s.user.email}</span>
                <span className="block text-xs" style={{ color: last && last.getTime() > quietSince ? "var(--color-text-muted)" : "var(--color-warning)" }}>
                  {!last ? "Henüz ders bitirmedi" : last.getTime() > quietSince ? "Bu hafta çalıştı" : `${QUIET_DAYS} gündür ders bitirmedi`}
                </span>
              </span>
              <LessonProgress done={s.progress.length} total={lessons} />
            </Link>
          );
        })}
      </List>
    </Page>
  );
}

/** What a student can actually open. */
const publishedLesson = { isPublished: true, chapter: { course: { isPublished: true } } };
