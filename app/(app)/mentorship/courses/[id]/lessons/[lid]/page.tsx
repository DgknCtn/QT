import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, FileText } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui-kit/button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireStudentOrMentor } from "../../../../access";
import { markLessonComplete, unmarkLessonComplete } from "../../../../actions";
import { BackLink, Card, Pill, RESOURCE_LABELS, ResourceIcon } from "../../../../parts";

/** The player page of a YouTube or Vimeo link. Other sites cannot be framed; they open in a new tab. */
function toEmbedUrl(url: string | null): string | null {
  const youtube = url?.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]+)/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url?.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
}

function OutsideLink({ href, icon, children, note }: { href: string; icon: React.ReactNode; children: React.ReactNode; note?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover-surface"
      style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      {icon}
      <span className="min-w-0 flex-1 text-sm font-medium text-primary">{children}</span>
      {note && <span className="shrink-0 text-xs text-muted">{note}</span>}
      <ExternalLink size={12} className="shrink-0 text-muted" aria-label="yeni sekmede açılır" />
    </a>
  );
}

export default async function LessonPage({ params }: { params: Promise<{ id: string; lid: string }> }) {
  const { id, lid } = await params;
  const { userId, isMentor } = await requireStudentOrMentor();
  const inCourse = { chapter: { course: { id, ...(isMentor ? {} : { isPublished: true }) } }, ...(isMentor ? {} : { isPublished: true }) };

  const [lesson, order, resources] = await Promise.all([
    prisma.lesson.findFirst({
      where: { id: lid, ...inCourse },
      include: { chapter: { select: { title: true, course: { select: { title: true } } } }, progress: { where: { userId }, select: { id: true } } },
    }),
    prisma.lesson.findMany({ where: inCourse, orderBy: [{ chapter: { order: "asc" } }, { order: "asc" }], select: { id: true, title: true } }),
    prisma.resource.findMany({ where: { lessonId: lid }, orderBy: { order: "asc" } }),
  ]);
  if (!lesson) notFound();

  const at = order.findIndex((l) => l.id === lid);
  const prev = order[at - 1];
  const next = order[at + 1];
  const done = lesson.progress.length > 0;
  const embedUrl = toEmbedUrl(lesson.videoUrl);
  const href = (lessonId: string) => `/mentorship/courses/${id}/lessons/${lessonId}`;

  return (
    <Page>
      <BackLink href={`/mentorship/courses/${id}`}>{lesson.chapter.course.title}</BackLink>
      <PageHeader title={lesson.title} sub={`${lesson.chapter.title} · Ders ${at + 1}/${order.length}`}>
        {!lesson.isPublished && <Pill tone="wait">Taslak</Pill>}
        {done && <Pill tone="good">Tamamlandı</Pill>}
      </PageHeader>

      {embedUrl && (
        <div className="aspect-video overflow-hidden rounded-xl bg-black">
          <iframe src={embedUrl} title={lesson.title} className="h-full w-full" allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
        </div>
      )}
      {lesson.videoUrl && !embedUrl && <OutsideLink href={lesson.videoUrl} icon={<ResourceIcon type="VIDEO" />}>Videoyu aç</OutsideLink>}
      {lesson.documentUrl && <OutsideLink href={lesson.documentUrl} icon={<FileText size={14} className="shrink-0 text-accent" aria-hidden="true" />}>Dokümanı aç</OutsideLink>}
      {lesson.content && <Card title="Ders notları"><Markdown>{lesson.content}</Markdown></Card>}

      {resources.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-primary">Bu dersin kaynakları</h2>
          {resources.map((r) => <OutsideLink key={r.id} href={r.url} icon={<ResourceIcon type={r.type} />} note={RESOURCE_LABELS[r.type]}>{r.title}</OutsideLink>)}
        </section>
      )}

      {!isMentor && (
        <form action={(done ? unmarkLessonComplete : markLessonComplete).bind(null, lid)}>
          <Button type="submit" variant={done ? "secondary" : "primary"} className="max-sm:w-full">
            <CheckCircle2 size={15} aria-hidden="true" /> {done ? "Tamamlandı işaretini kaldır" : "Dersi tamamladım"}
          </Button>
        </form>
      )}

      <nav aria-label="Dersler arası" className="flex items-start justify-between gap-6 border-t pt-4 text-sm" style={{ borderColor: "var(--color-bg-border)" }}>
        {prev ? <Link href={href(prev.id)} className="inline-flex items-center gap-1.5 text-accent hover:underline"><ArrowLeft size={13} className="shrink-0" aria-hidden="true" /> {prev.title}</Link> : <span />}
        {next
          ? <Link href={href(next.id)} className="inline-flex items-center gap-1.5 text-right text-accent hover:underline">{next.title} <ArrowRight size={13} className="shrink-0" aria-hidden="true" /></Link>
          : <Link href={`/mentorship/courses/${id}`} className="text-right text-accent hover:underline">Kursa dön</Link>}
      </nav>
    </Page>
  );
}
