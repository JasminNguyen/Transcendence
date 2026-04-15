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
export async function getAuthenticatedUser(options?: {
  pageAllowTemp2FASession?: boolean;
}): Promise<User | null> {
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

  //!allowTemp2FASession means: this route/page does not permit temp sessions.
  //session.tempSessionFor2FA === true means: this is a temporary pre-2FA session.
  if (!options?.pageAllowTemp2FASession && session.tempSessionFor2FA === true) {
    return null;
  }
  return session.user;
}

/**
 * Redirects authenticated users to a target route.
 *
 * Useful in public pages where logged-in users should not stay on marketing
 * or auth entry pages.
 *
 * @param destination - Route to redirect authenticated users to.
 */
export async function redirectIfAuthenticated(
  destination: string = "/user-dashboard"
): Promise<void> {
  // Short-circuit before DB access when no session cookie exists.
  const token = (await cookies()).get("session")?.value;

  if (!token) {
    return;
  }

  const user = await getAuthenticatedUser();

  if (user) {
    redirect(destination);
  }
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
    //if there is no user or if the session is a temp session for 2FA setup, redirect to login page (this means they are not fully authenticated yet, they need to complete the 2FA setup process first)
    redirect("/login");
  }

  return user;
}
