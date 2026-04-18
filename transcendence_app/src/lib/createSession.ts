import sha256 from "@/lib/crypto"; //helper function in lib
import crypto from "crypto"; //for random byte generation and hashing
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here

/**
 * brief - creates a session for the user after they log in, this involves creating a random session token, hashing it, storing the hash in the database with an association to the user and an expiry date, and then setting a cookie with the session token in the user's browser so that they stay logged in across requests, if tempSessionFor2FA is true, this indicates that this session is being created during the login process for a user that has 2FA enabled, and this session will be short-lived and will have a flag set in the database to indicate that 2FA verification is still required, the frontend will check for this flag in the response from the login API route and if it's present, it will redirect the user to the 2FA code input form instead of the dashboard
 * @param user - the user object for the user that just logged in, we need this to get the user's id to associate the session with the user in the database
 * @param tempSessionFor2FA - a boolean flag indicating whether this session is being created during the login process for a user that has 2FA enabled, if true, this session will be short-lived and will have a flag set in the database to indicate that 2FA verification is still required, the frontend will check for this flag in the response from the login API route and if it's present, it will redirect the user to the 2FA code input form instead of the dashboard
 * @returns - a NextResponse object with the session cookie set if successful, or an error response if there was an issue creating the session
 */
export default async function createSession(user: any, tempSessionFor2FA: boolean) {
  let isSecureCookie;
  if (process.env.NODE_ENV === "production") {
    isSecureCookie = true;
  } else {
    isSecureCookie = false;
  }

  // create session token (to make the user stay logged in across requests), token will be used by the browser in future request to identify the user
  const sessionToken = crypto.randomBytes(32).toString("hex"); // creates a random string/pw
  const tokenHash = sha256(sessionToken); //this random pw will be stored in the db as a hash

  // Set expiry (7 days here)
  let expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  // let expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  if (tempSessionFor2FA == true) {
    expiresAt = new Date(Date.now() + 2 * 60 * 1000); // if 2FA verification is required, we make the session expire in 2 minutes since the user has a short amount of time to enter their 2FA code before they have to log in again
  }
  // Store the session in the db (the session is connected to the user)
  await prisma.session.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
      tempSessionFor2FA,
    },
  });

  // 6. If everything is valid, return a success response and set the session cookie
  const response = NextResponse.json(
    { message: "Sign in successful", tempSessionFor2FA: tempSessionFor2FA },
    { status: 200 }
  );

  response.cookies.set("session", sessionToken, {
    httpOnly: true, //javascript is not allowed to access this cookie, only the browser can send it with requests, this is important for security to prevent XSS attacks (js injection)
    secure: isSecureCookie, // send over HTTPS in production while keeping local HTTP development working
    sameSite: "lax", //cookie is sent on same-site requests which prevents CSRF attacks (request from another site), but still sent on top-level navigation to allow normal login flow
    path: "/",
    expires: expiresAt,
  });
  return response; //return the response with the cookie set
}
