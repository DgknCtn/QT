import { notFound } from "next/navigation";
import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { prisma } from "@/lib/prisma";
import { requireMentor } from "../../../../../access";
import { BackLink } from "../../../../../parts";
import { LessonForm } from "../lesson-form";

export default async function NewLessonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ chapterId?: string }> }) {
  const [{ id }, { chapterId }] = await Promise.all([params, searchParams]);
  await requireMentor();
  const chapter = typeof chapterId === "string" ? await prisma.chapter.findFirst({ where: { id: chapterId, courseId: id }, include: { course: { select: { title: true } } } }) : null;
  if (!chapter) notFound();

  return (
    <Page width="narrow">
      <BackLink href={`/mentorship/admin/courses/${id}`}>{chapter.course.title}</BackLink>
      <PageHeader title="Ders ekle" sub={chapter.title} />
      <LessonForm courseId={id} chapterId={chapter.id} />
    </Page>
  );
}
