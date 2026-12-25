import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

/** Who is looking at the mentorship pages. Signed-out visitors go to the login page. */
export async function getMentorshipViewer() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, menteeProfile: { select: { status: true } } },
  });
  return { userId: user.id, isMentor: row?.role === "ADMIN", status: row?.menteeProfile?.status ?? null };
}

export async function requireMentor(): Promise<void> {
  if (!(await getMentorshipViewer()).isMentor) redirect("/mentorship");
}

/** An approved student, or the mentor previewing. */
export async function requireStudentOrMentor() {
  const viewer = await getMentorshipViewer();
  if (!viewer.isMentor && viewer.status !== "ACTIVE") redirect("/mentorship");
  return viewer;
}
