import sha256 from "@/lib/crypto"; //helper function in lib
import crypto from "crypto"; //for random byte generation and hashing
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here

/**
 * brief - create session token for the user (store it in db, and set it as a cookie in the response) so that the user can stay logged in across requests
 * @param user 
 * @returns a JSON response indicating success of the sign-in attempt, and sets a session cookie in the response
 */
export default async function createSession(user: any, twoFactorVerificationRequired:boolean) {
// create session token (to make the user stay logged in across requests), token will be used by the browser in future request to identify the user
const sessionToken = crypto.randomBytes(32).toString("hex"); // creates a random string/pw
const tokenHash = sha256(sessionToken); //this random pw will be stored in the db as a hash

// Set expiry (7 days here)
//const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
let expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
if(twoFactorVerificationRequired == true) {
  expiresAt = new Date(Date.now() + 2 * 60 * 1000); // if 2FA verification is required, we make the session expire in 2 minutes since the user has a short amount of time to enter their 2FA code before they have to log in again
}
// Store the session in the db (the session is connected to the user)
await prisma.session.create({
  data: {
    tokenHash,
    userId: user.id,
    expiresAt,
    twoFactorVerificationRequired,
  },
});

// 6. If everything is valid, return a success response and set the session cookie
const response = NextResponse.json(
  { message: "Sign in successful", twoFactorEnabled: twoFactorVerificationRequired },
  { status: 200 },
);

response.cookies.set("session", sessionToken, {
  httpOnly: true, //javascript is not allowed to access this cookie, only the browser can send it with requests, this is important for security to prevent XSS attacks (js injection)
  secure: false, //  cookie sent over HTTPS only -> right now set to false for local dev -> should be true in production when we have HTTPS to prevent cookie from being sent over unencrypted connections
  sameSite: "lax", //cookie is sent on same-site requests which prevents CSRF attacks (request from another site), but still sent on top-level navigation to allow normal login flow
  path: "/",
  expires: expiresAt,
});
    return response; //return the response with the cookie set
}
