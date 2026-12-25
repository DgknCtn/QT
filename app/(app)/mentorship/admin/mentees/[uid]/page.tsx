import { notFound } from "next/navigation";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui-kit/button";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { formatEt } from "@/lib/time/format";
import { requireMentor } from "../../../access";
import { addMentorNote, deleteMentorNote } from "../../../actions";
import { BackLink, Card, LessonProgress, List, StatusPill, iconAction } from "../../../parts";
import { AccessButtons } from "../../access-buttons";

export default async function StudentPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  await requireMentor();
  const [student, courses] = await Promise.all([
    prisma.user.findUnique({
      where: { id: uid },
      select: { email: true, name: true, menteeProfile: true, mentorNotes: { orderBy: { createdAt: "desc" } } },
    }),
    prisma.course.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      select: {
        id: true, title: true,
        chapters: {
          orderBy: { order: "asc" },
          select: { lessons: { where: { isPublished: true }, orderBy: { order: "asc" }, select: { id: true, title: true, progress: { where: { userId: uid }, select: { completedAt: true } } } } },
        },
      },
    }),
  ]);
  if (!student?.menteeProfile) notFound();
  const { status, approvedAt } = student.menteeProfile;

  return (
    <Page>
      <BackLink href="/mentorship/admin/mentees">Öğrenciler</BackLink>
      <PageHeader
        title={<span className="break-all">{student.name || student.email}</span>}
        sub={<span className="flex flex-wrap items-center gap-2"><StatusPill status={status} />{student.name && <span className="break-all">{student.email}</span>}{approvedAt && <span>{formatEt(approvedAt, "d MMMM yyyy")} tarihinde onaylandı</span>}</span>}
      >
        <AccessButtons userId={uid} status={status} />
      </PageHeader>

      <Card title="Not yaz">
        <form action={addMentorNote.bind(null, uid)} className="space-y-3">
          <textarea aria-label="Not" name="content" rows={3} required maxLength={5000} placeholder="Gözlemin veya önerin. Öğrencin bu notu görür." className="field-input resize-y" />
          <div className="flex justify-end"><Button type="submit" variant="primary">Notu ekle</Button></div>
        </form>
      </Card>

      <List title={`Notların (${student.mentorNotes.length})`} empty="Henüz not yazmadın.">
        {student.mentorNotes.map((note) => (
          <div key={note.id} className="flex items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="whitespace-pre-wrap text-sm text-primary">{note.content}</p>
              <p className="mt-1 text-xs text-muted">{formatEt(note.createdAt, "d MMMM yyyy, HH:mm")}</p>
            </div>
            <ConfirmButton question="Not silinsin mi?" onConfirm={deleteMentorNote.bind(null, note.id, uid)} aria-label="Notu sil" className={iconAction}><Trash2 size={14} aria-hidden="true" /></ConfirmButton>
          </div>
        ))}
      </List>

      {courses.map((course) => {
        const lessons = course.chapters.flatMap((c) => c.lessons);
        return (
          <Card key={course.id} title={course.title}>
            <LessonProgress done={lessons.filter((l) => l.progress.length > 0).length} total={lessons.length} />
            <ul className="space-y-2">
              {lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-2.5 text-sm">
                  {l.progress[0]
                    ? <CheckCircle2 size={14} className="shrink-0" style={{ color: "var(--color-success)" }} aria-label="Tamamlandı" />
                    : <Circle size={14} className="shrink-0 text-muted" aria-label="Tamamlanmadı" />}
                  <span className="min-w-0 flex-1 text-secondary">{l.title}</span>
                  {l.progress[0] && <span className="shrink-0 text-xs text-muted">{formatEt(l.progress[0].completedAt, "d MMM")}</span>}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </Page>
  );
}
