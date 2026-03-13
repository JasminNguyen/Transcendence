import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { redirect } from "next/navigation"; // importing redirect to redirect the user to the login page if they are not logged in
import { cookies } from "next/headers"; //importing cookies to read the session cookie from the request
import sha256 from "@/lib/crypto";
import type { User } from "@prisma/client";

/**
 * Reads the `session` cookie and returns a SHA-256 hash of its value.
 *
 * The database stores token hashes (not raw tokens), so callers should use this
 * hash to look up sessions.
 *
 * @returns The hashed session token, or `null` when no session cookie exists.
 */
export async function getSessionTokenHashFromCookie(): Promise<string | null> {
  const token = (await cookies()).get("session")?.value;

  if (!token) {
    return null;
  }

  return sha256(token);
}

/**
 * Resolves the authenticated user from the current request's session cookie.
 *
 * This function does NOT redirect. It is appropriate for API route handlers
 * that must return `401 Unauthorized` JSON responses.
 *
 * Note: as a housekeeping step, it deletes expired sessions each time it runs.
 *
 * @returns The authenticated user, or `null` if no valid session is present.
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  await prisma.session.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });

  const tokenHash = await getSessionTokenHashFromCookie();

  if (!tokenHash) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session || !session.user || session.expiresAt < new Date()) {
    return null;
  }

  return session.user;
}

/**
 * Enforces authentication for page rendering.
 *
 * If a valid session exists, returns the authenticated user.
 * If not, triggers a Next.js navigation redirect to `/login`.
 *
 * Use this in Server Components / protected layouts and pages.
 * Do NOT use it in API route handlers (prefer `getAuthenticatedUser()`).
 *
 * @returns The authenticated user (never `null`; unauthenticated requests redirect).
 */
export default async function checkUserLoggedIn(): Promise<User> {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

/**
 * Resolves the authenticated admin user from the current request's session cookie.
 *
 * This function does NOT redirect. It is appropriate for API route handlers
 * that must return `401 Unauthorized` or `403 Forbidden` JSON responses.
 *
 * @returns The authenticated admin user, or `null` if no valid admin session is present.
 */
export async function getAdminUser(): Promise<User | null> {
  const user = await getAuthenticatedUser();

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  return user;
}

/**
 * Enforces admin authentication for page rendering.
 *
 * If a valid admin session exists, returns the authenticated admin user.
 * If not authenticated, redirects to `/login`.
 * If authenticated but not an admin, redirects to `/userDashboard`.
 *
 * Use this in Server Components / admin-protected layouts and pages.
 * Do NOT use it in API route handlers (prefer `getAdminUser()`).
 *
 * @returns The authenticated admin user (never `null`; non-admin requests redirect).
 */
export async function checkUserIsAdmin(): Promise<User> {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "ADMIN") {
    redirect("/userDashboard");
  }

  return user;
}
