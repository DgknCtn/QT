import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireMentor } from "../../../../../access";
import { BackLink, smallAction } from "../../../../../parts";
import { LessonForm } from "../lesson-form";

export default async function EditLessonPage({ params }: { params: Promise<{ id: string; lid: string }> }) {
  const { id, lid } = await params;
  await requireMentor();
  const lesson = await prisma.lesson.findFirst({
    where: { id: lid, chapter: { courseId: id } },
    include: { chapter: { select: { title: true, course: { select: { title: true } } } } },
  });
  if (!lesson) notFound();

  return (
    <Page width="narrow">
      <BackLink href={`/mentorship/admin/courses/${id}`}>{lesson.chapter.course.title}</BackLink>
      <PageHeader title="Dersi düzenle" sub={lesson.chapter.title}>
        <Link href={`/mentorship/courses/${id}/lessons/${lid}`} className={smallAction}><Eye size={12} aria-hidden="true" /> Önizle</Link>
      </PageHeader>
      <LessonForm courseId={id} chapterId={lesson.chapterId} lesson={lesson} />
    </Page>
  );
}
