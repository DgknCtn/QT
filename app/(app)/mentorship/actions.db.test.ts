import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { startTestDatabase } from "@/lib/test-database";

const ctx = vi.hoisted(() => ({ prisma: null as unknown, userId: "mentor" }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: () => {}, notFound: () => { throw new Error("not found"); } }));
vi.mock("@/lib/prisma", () => ({ prisma: new Proxy({}, { get: (_t, key) => (ctx.prisma as Record<PropertyKey, unknown>)[key] }) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: ctx.userId, email: `${ctx.userId}@example.com` } } }) } }),
}));

import { saveLesson } from "./actions";
import LessonPage from "./courses/[id]/lessons/[lid]/page";

let database: Awaited<ReturnType<typeof startTestDatabase>>;
beforeAll(async () => {
  database = await startTestDatabase();
  ctx.prisma = database.prisma;
  await database.prisma.user.create({ data: { id: "mentor", email: "mentor@example.com", role: "ADMIN" } });
  await database.prisma.course.create({ data: { id: "c", title: "C", chapters: { create: { id: "h", title: "H", lessons: { create: { id: "l", title: "L", isPublished: true } } } } } });
}, 60_000);
afterAll(() => database?.stop());

it("takes a lesson down when the box is unticked: a browser sends nothing for it", async () => {
  const form = new FormData();
  for (const [k, v] of Object.entries({ id: "l", chapterId: "h", courseId: "c", title: "L" })) form.set(k, v);
  await saveLesson(form);
  expect((await database.prisma.lesson.findUniqueOrThrow({ where: { id: "l" } })).isPublished).toBe(false);
  form.set("isPublished", "true");
  await saveLesson(form);
  expect((await database.prisma.lesson.findUniqueOrThrow({ where: { id: "l" } })).isPublished).toBe(true);
});

it("opens a lesson of an unpublished course for the mentor only", async () => {
  await database.prisma.user.create({ data: { id: "student", email: "student@example.com", menteeProfile: { create: { status: "ACTIVE" } } } });
  const open = () => LessonPage({ params: Promise.resolve({ id: "c", lid: "l" }) });
  await expect(open()).resolves.toBeTruthy();
  ctx.userId = "student";
  await expect(open()).rejects.toThrow("not found");
  await database.prisma.course.update({ where: { id: "c" }, data: { isPublished: true } });
  await expect(open()).resolves.toBeTruthy();
});
