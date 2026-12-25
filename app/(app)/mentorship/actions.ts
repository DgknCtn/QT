"use server";

import { assertId } from "@/lib/schemas/fields";
import { ResourceType } from "@prisma/client";
import { optionalString, optionalUrl, requiredEnum, requiredString, requiredUrl } from "@/lib/schemas/form";
import { prisma } from "@/lib/prisma";
import { ensureUser, requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// ─── Mentee actions ────────────────────────────────────────────────────────

export async function requestMenteeAccess() {
  const user = await ensureUser();
  await prisma.menteeProfile.upsert({
    where:  { userId: user.id },
    update: {},
    create: { userId: user.id, status: "PENDING" },
  });
  revalidatePath("/mentorship");
}

export async function approveMentee(userId: string) {
  assertId(userId);
  await requireAdmin();
  await prisma.menteeProfile.update({
    where:  { userId },
    data:   { status: "ACTIVE", approvedAt: new Date() },
  });
  revalidatePath("/mentorship/admin/mentees");
}

export async function rejectMentee(userId: string) {
  assertId(userId);
  await requireAdmin();
  await prisma.menteeProfile.update({
    where: { userId },
    data:  { status: "REJECTED" },
  });
  revalidatePath("/mentorship/admin/mentees");
}

// ─── Course actions ────────────────────────────────────────────────────────

export async function saveCourse(formData: FormData) {
  await requireAdmin();
  const id          = optionalString(formData, "id");
  const title       = requiredString(formData, "title", "Başlık");
  const description = optionalString(formData, "description");
  const isPublished = formData.get("isPublished") === "true";

  if (id) {
    await prisma.course.update({ where: { id }, data: { title, description, isPublished } });
  } else {
    const maxOrder = await prisma.course.aggregate({ _max: { order: true } });
    await prisma.course.create({ data: { title, description, isPublished, order: (maxOrder._max.order ?? 0) + 1 } });
  }
  revalidatePath("/mentorship/admin/courses");
  revalidatePath("/mentorship");
}

export async function deleteCourse(id: string) {
  assertId(id);
  await requireAdmin();
  await prisma.course.delete({ where: { id } });
  revalidatePath("/mentorship/admin/courses");
  revalidatePath("/mentorship");
}

export async function toggleCoursePublished(id: string, current: boolean) {
  assertId(id);
  await requireAdmin();
  await prisma.course.update({ where: { id }, data: { isPublished: !current } });
  revalidatePath("/mentorship/admin/courses");
  revalidatePath("/mentorship");
}

// ─── Chapter actions ───────────────────────────────────────────────────────

export async function saveChapter(formData: FormData) {
  await requireAdmin();
  const id          = optionalString(formData, "id");
  const courseId    = requiredString(formData, "courseId");
  const title       = requiredString(formData, "title", "Başlık");
  const description = optionalString(formData, "description");

  if (id) {
    await prisma.chapter.update({ where: { id }, data: { title, description } });
  } else {
    const maxOrder = await prisma.chapter.aggregate({ where: { courseId }, _max: { order: true } });
    await prisma.chapter.create({ data: { courseId, title, description, order: (maxOrder._max.order ?? 0) + 1 } });
  }
  revalidatePath(`/mentorship/admin/courses/${courseId}`);
}

export async function deleteChapter(id: string, courseId: string) {
  assertId(id);
  assertId(courseId);
  await requireAdmin();
  await prisma.chapter.delete({ where: { id } });
  revalidatePath(`/mentorship/admin/courses/${courseId}`);
}

// ─── Lesson actions ────────────────────────────────────────────────────────

export async function saveLesson(formData: FormData) {
  await requireAdmin();
  const id          = optionalString(formData, "id");
  const chapterId   = requiredString(formData, "chapterId");
  const courseId    = requiredString(formData, "courseId");
  const title       = requiredString(formData, "title", "Başlık");
  const content     = optionalString(formData, "content", "İçerik", 100_000);
  const videoUrl    = optionalUrl(formData, "videoUrl", "Bağlantı");
  const documentUrl = optionalUrl(formData, "documentUrl", "Bağlantı");
  const isPublished = formData.get("isPublished") !== "false";

  if (id) {
    await prisma.lesson.update({ where: { id }, data: { title, content, videoUrl, documentUrl, isPublished } });
  } else {
    const maxOrder = await prisma.lesson.aggregate({ where: { chapterId }, _max: { order: true } });
    await prisma.lesson.create({
      data: { chapterId, title, content, videoUrl, documentUrl, isPublished, order: (maxOrder._max.order ?? 0) + 1 },
    });
  }
  revalidatePath(`/mentorship/admin/courses/${courseId}`);
  redirect(`/mentorship/admin/courses/${courseId}`);
}

export async function deleteLesson(id: string, courseId: string) {
  assertId(id);
  assertId(courseId);
  await requireAdmin();
  await prisma.lesson.delete({ where: { id } });
  revalidatePath(`/mentorship/admin/courses/${courseId}`);
}

// ─── Progress actions ──────────────────────────────────────────────────────

/**
 * Ders erisiminin action seviyesindeki kapisi.
 *
 * Arayuz onaylanmamis menteelere ders gostermiyordu, ama `"use server"`
 * export'lari dogrudan cagrilabilir: oturumu olan herhangi biri istedigi
 * lessonId icin ilerleme yazabiliyordu. Arayuzdeki kisit, yetki kontrolu
 * yerine gecmez.
 */
async function requireActiveMenteeForLesson(userId: string, lessonId: string) {
  const profile = await prisma.menteeProfile.findUnique({
    where: { userId },
    select: { status: true },
  });
  if (profile?.status !== "ACTIVE") throw new Error("Mentorluk erişimin aktif değil.");

  // Ders (ve icinde bulundugu kurs) gercekten yayinda mi.
  const lesson = await prisma.lesson.findFirst({
    where: { id: lessonId, isPublished: true, chapter: { course: { isPublished: true } } },
    select: { id: true },
  });
  if (!lesson) throw new Error("Ders bulunamadı.");
}

export async function markLessonComplete(lessonId: string) {
  assertId(lessonId);
  const user = await ensureUser();
  await requireActiveMenteeForLesson(user.id, lessonId);
  await prisma.lessonProgress.upsert({
    where:  { userId_lessonId: { userId: user.id, lessonId } },
    update: {},
    create: { userId: user.id, lessonId },
  });
  revalidatePath("/mentorship");
}

export async function unmarkLessonComplete(lessonId: string) {
  assertId(lessonId);
  const user = await ensureUser();
  await prisma.lessonProgress.deleteMany({ where: { userId: user.id, lessonId } });
  revalidatePath("/mentorship");
}

// ─── Resource actions ──────────────────────────────────────────────────────

export async function saveResource(formData: FormData) {
  await requireAdmin();
  const id          = optionalString(formData, "id");
  const title       = requiredString(formData, "title", "Başlık");
  const description = optionalString(formData, "description");
  const type        = requiredEnum(formData, "type", Object.values(ResourceType), "Tür");
  const url         = requiredUrl(formData, "url", "Bağlantı");
  const category    = optionalString(formData, "category");
  const lessonId    = optionalString(formData, "lessonId");

  if (id) {
    await prisma.resource.update({ where: { id }, data: { title, description, type, url, category, lessonId } });
  } else {
    const maxOrder = await prisma.resource.aggregate({ _max: { order: true } });
    await prisma.resource.create({ data: { title, description, type, url, category, lessonId, order: (maxOrder._max.order ?? 0) + 1 } });
  }
  revalidatePath("/mentorship/admin/resources");
  revalidatePath("/mentorship/resources");
}

export async function deleteResource(id: string) {
  assertId(id);
  await requireAdmin();
  await prisma.resource.delete({ where: { id } });
  revalidatePath("/mentorship/admin/resources");
  revalidatePath("/mentorship/resources");
}

// ─── Mentor Notes ─────────────────────────────────────────────────────────

export async function addMentorNote(menteeId: string, formData: FormData) {
  assertId(menteeId);
  await requireAdmin();
  const content = optionalString(formData, "content", "Not");
  if (!content) return;
  await prisma.mentorNote.create({ data: { menteeId, content } });
  revalidatePath(`/mentorship/admin/mentees/${menteeId}`);
}

export async function deleteMentorNote(noteId: string, menteeId: string) {
  assertId(noteId);
  assertId(menteeId);
  await requireAdmin();
  await prisma.mentorNote.delete({ where: { id: noteId } });
  revalidatePath(`/mentorship/admin/mentees/${menteeId}`);
}

// ─── Admin: set user role ──────────────────────────────────────────────────

export async function setUserRole(targetUserId: string, role: "ADMIN" | "STUDENT") {
  assertId(targetUserId);
  const admin = await requireAdmin();
  if (role !== "ADMIN" && role !== "STUDENT") throw new Error("Geçersiz rol.");
  // Also guarantees that at least one admin always remains.
  if (targetUserId === admin.id) throw new Error("Kendi rolünü değiştiremezsin.");
  await prisma.user.update({ where: { id: targetUserId }, data: { role } });
  console.info("Role changed", { by: admin.id, target: targetUserId, role });
  revalidatePath("/mentorship/admin/mentees");
}
