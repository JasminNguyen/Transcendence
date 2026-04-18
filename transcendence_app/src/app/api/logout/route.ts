import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getSessionTokenHashFromCookie } from "@/lib/authCookie";

/**
 * Logs out the current user.
 *
 * If a valid session cookie exists, its corresponding session row is removed
 * from the database. The response always clears the `session` cookie on the client.
 *
 * @returns JSON response `{ ok: true }` and a cookie expiration for `session`.
 */
export async function POST() {
  let isSecureCookie;
  if (process.env.NODE_ENV === "production") {
    isSecureCookie = true;
  } else {
    isSecureCookie = false;
  }

  const tokenHash = await getSessionTokenHashFromCookie();

  if (tokenHash) {
    await prisma.session.deleteMany({ where: { tokenHash } });
  }

  const res = NextResponse.json({ ok: true }, { status: 200 });
  res.cookies.set("session", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: "lax",
  });
  return res;
}
