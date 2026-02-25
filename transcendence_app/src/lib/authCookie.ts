import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { redirect } from "next/navigation"; // importing redirect to redirect the user to the login page if they are not logged in
import { cookies } from "next/headers"; //importing cookies to read the session cookie from the request
import sha256 from "@/lib/crypto";
import type { User } from "@prisma/client";


/**
 * brief - checks if the user is logged in by verifying the session cookie and returns the user object if valid, otherwise redirects to the login page
 * @param none
 * @returns the user object if the session is valid, or redirects to /login if not
 */
export default async function checkUserLoggedIn(): Promise<User> {
   // remove all expired sessions whenever auth is checked.
   await prisma.session.deleteMany({
     where: { expiresAt: { lt: new Date() } },
   });

   const token = (await cookies()).get("session")?.value; // read the session cookie from the request

   if (!token) redirect("/login"); // if there is no session cookie, redirect to the login page

   const tokenHash = sha256(token); // hash the session token to compare against the stored hash in the database

   const session = await prisma.session.findUnique({ // look up the session in the database by the hashed token
     where: { tokenHash },
     include: { user: true },
   });

   if (!session || !session.user || session.expiresAt < new Date()) {
     redirect("../login");
   }

   return session.user;
}
