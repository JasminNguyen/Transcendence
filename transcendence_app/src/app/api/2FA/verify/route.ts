//POST - /api/2FA/verify - Verify a 2FA code for the user (used for both setup and login)
import {NextResponse} from "next/server"
import verifyTotp from "@/lib/2FA/verify"
import {prisma} from "@/lib/prisma"; //prisma client to talk to db
import crypto from "crypto"; //for random byte generation and hashing
import bcrypt from "bcrypt";
import createSession from "@/lib/createSession";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { getSessionTokenHashFromCookie } from "@/lib/authCookie";
/**
 * brief - verifies the 6-digit code entered by the user against the secret stored in the database (for login) or the temp secret stored in the database (for setup)
 * @param req - the request object containing the 6-digit code in the JSON body
 * @returns - a JSON response indicating success or failure of the verification and recovery codes if they were generated during setup
 * 
 * flow - 
 * 1) check if user is logged in by checking cookies, if not return error
 * 2) get the 6-digit code from the request body
 * 3) if setup process (user doesn't have 2FA enabled yet), verify the code against the temp secret stored in the database, if valid, set twoFactorEnabled to true, move temp secret to permanent secret, generate recovery codes, and clear temp secret
 * 4) if login process (user already has 2FA enabled), verify the code against the permanent secret stored in the database, if valid, allow login to proceed (this will be handled in the login API route after this verification step)
 */

export async function POST(req: Request) {
    const user = await getAuthenticatedUser({pageAllowTemp2FASession: true}); //get the authenticated user from the session cookie, allow temp sessions for 2FA setup/login process
    if (!user) {
      return NextResponse.json({ error: "User not authenticated" }, { status: 401 });
    }
  

    //0) validate code from request body before using it
    let code: unknown; //init code variable to hold the 6-digit code
    try { 
        const body = await req.json();
        code = body.code; //get code from request body
    } catch (error) {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
    if (typeof code !== "string" && typeof code !== "number") { //validate that code is a string or number, if not return error
      return NextResponse.json(
        { error: "Missing or invalid code" },
        { status: 400 },
      );
    }

    //1) verify code
    if (!user.twoFactorEnabled) //either if SETUP process: verify against temp secret
    {
      const result = await verifyTotp(
        String(code),
        String(user.twoFactorTemp || null), //use temp secret for verification during setup process, this will be null if the user tries to verify without going through the setup process, which will cause the verification to fail and return an error
      );
      if (!result.valid) {
        return NextResponse.json({ error: "Invalid code" }, { status: 400 });
      }

      var recoveryCodes = null;
      const recoveryCodesGenerated = Array.from(
        { length: 5 },
        () => crypto.randomBytes(4).toString("hex"), //generate 5 random recovery codes, each 8 characters long (4 bytes in hex), these will be shown to the user once and stored in db as hashes
      );

      const recoveryCodeRows = await Promise.all(
        recoveryCodesGenerated.map(async (code) => ({
          codeHash: await bcrypt.hash(code, 10), //hash recovery code
        })),
      );
      await prisma.user.update({
        //put 2FA info in database for this user
        where: { email: user.email },
        data: {
          twoFactorEnabled: true,
          twoFactorSecret: user.twoFactorTemp, //move temp secret to permanent secret
          twoFactorTemp: null, //clear temp secret

          //put recovery codes in separate table with relation to user, we will store the hash of the code for security, not the plain text code
          // relation write:
          recoveryCodes: {
            deleteMany: {}, // optional: clear old codes
            createMany: {
              data: recoveryCodeRows,
            },
          },
        },
      });
      recoveryCodes = recoveryCodesGenerated; //return these to the user so they can save them, we won't store them in plain text in the database, only their hashes

      return NextResponse.json({success: true, recoveryCodes: recoveryCodes || null,}); //return recovery codes if they were generated, otherwise return null
    } 
    else //if this is LOGIN process: verify against permanent secret
    {
      //check whether the user has 2fa enabled
      if (!user.twoFactorEnabled) {
        return NextResponse.json({ error: "2FA not enabled for this user" }, { status: 400 });
      }
      if(user.twoFactorEnabled && !user.twoFactorSecret) {
        return NextResponse.json({ error: "2FA secret not found for this user" }, { status: 400 });
      }
      //verify the 6 digit code
      const result = await verifyTotp(
        String(code),
        String(user.twoFactorSecret || null),
      );
      if (!result.valid) {
        return NextResponse.json({ error: "Invalid code" }, { status: 400 });
      }
      //if code valid, set the tempSessionFor2FA field to false for this user's session in the database, this will indicate that the user has completed the 2FA verification step and can now access protected routes, this field will be checked in the auth middleware for protected routes
      // after TOTP success:
      const tokenHash = await getSessionTokenHashFromCookie(); //get the session token hash from the cookie 
      if (!tokenHash) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      await prisma.session.updateMany({
        where: {
          tokenHash, //only update the session that is currently requiring 2FA verification
          userId: user.id,
          tempSessionFor2FA: true,
        },
        data: {
          tempSessionFor2FA: false,
        },
      });
      return await createSession(user, false); //create a new session for the user now that they have completed the 2FA verification step, this session will not have the tempSessionFor2FA flag set, so it will be a normal session that allows access to protected routes
    }

}
