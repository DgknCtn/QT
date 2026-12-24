import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";

/**
 * Shared server-side auth helpers for Server Actions and Server Components.
 *
 * This module deliberately does NOT carry the "use server" directive: in a
 * "use server" file every export becomes a callable server action, which would
 * expose these helpers as public endpoints. Import them from action files
 * instead of re-declaring a local copy -- the duplicated local variants are how
 * `knowledge/actions.ts` ended up with no auth check at all.
 */

/** The authenticated Supabase user. Throws if there is no session. */
export async function getSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

/** The authenticated user's id -- use this to scope every query and mutation. */
export async function requireUserId(): Promise<string> {
  const user = await getSessionUser();
  return user.id;
}

/**
 * Ensures a `User` row exists for the current session and returns it.
 * Supabase owns the auth record; this mirrors it into our own table on first use.
 */
export async function ensureUser(): Promise<User> {
  const user = await getSessionUser();
  return prisma.user.upsert({
    where: { id: user.id },
    update: {},
    create: {
      id: user.id,
      email: user.email ?? "",
      name: (user.user_metadata?.name as string | undefined) ?? null,
    },
  });
}

/** The current user, but only if they are an ADMIN. Throws otherwise. */
export async function requireAdmin(): Promise<User> {
  const user = await getSessionUser();
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || dbUser.role !== "ADMIN") throw new Error("Not authorized");
  return dbUser;
}

/**
 * The session's user with their role, or null. Cached for the duration of one
 * server render, so a page and each query it calls share a single lookup.
 */
const getViewer = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } });
  return { id: user.id, isAdmin: dbUser?.role === "ADMIN" };
});

/** For deciding what to show. Not a guard: use `requireAdminPage` for that. */
export async function isCurrentUserAdmin(): Promise<boolean> {
  return (await getViewer())?.isAdmin ?? false;
}

/** Guard for pages and the queries behind them: no session goes to /login. */
export async function requireUserPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

/**
 * Same, for admin-only content. Others get a 404 so the page's existence is not
 * confirmed. Call it in each page and query: a layout check is not enough,
 * because layouts do not re-run on client-side navigation.
 */
export async function requireAdminPage() {
  const viewer = await requireUserPage();
  if (!viewer.isAdmin) notFound();
  return viewer;
}
