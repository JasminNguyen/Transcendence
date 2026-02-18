import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import crypto from "crypto"; //for hashing the session tokens
import { NextResponse } from "next/server"; //for returning JSON responses and setting cookies
import { cookies } from "next/headers"; //for accessing cookies from the request


function sha256(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/**
 * brief API route for logging out the user (deletes the session cookie and invalidates the session in the database)
  * @param none
  * @return a JSON response with { ok: true } and a Set-Cookie header to delete the session cookie
 */
export async function POST() {
     const cookieStore = await cookies();
     const token = cookieStore.get("session")?.value;

     if (token) {
       const tokenHash = sha256(token);
       await prisma.session.deleteMany({ where: { tokenHash } });
     }

     const res = NextResponse.json({ ok: true }, { status: 200 });
     res.cookies.set("session", "", { path: "/", expires: new Date(0) });
     return res;
}
