import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import crypto from "crypto"; //importing crypto for hashing the session tokens
import { redirect } from "next/navigation"; // importing redirect to redirect the user to the signin page if they are not logged in
import { cookies } from "next/headers"; //importing cookies to read the session cookie from the request


function sha256(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/**
 * brief - checks if the user is logged in by verifying the session cookie and returns the user object if valid, otherwise redirects to the signin page
 * @param none
 * @returns the user object if the session is valid, or redirects to /signin if not
 */
export default async function checkUserLoggedIn() {
   const token = (await cookies()).get("session")?.value; // read the session cookie from the request

   if (!token) redirect("../login"); // if there is no session cookie, redirect to the signin page

   const tokenHash = sha256(token); // hash the session token to compare against the stored hash in the database

   const session = await prisma.session.findUnique({ // look up the session in the database by the hashed token
     where: { tokenHash },
     include: { user: true },
   });

   if (!session || session.expiresAt < new Date()) {
     // optional cleanup
     if (session) await prisma.session.delete({ where: { tokenHash } });
     redirect("../login");
   }

   return session.user;
}

