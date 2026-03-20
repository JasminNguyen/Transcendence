//POST /api/login - Log in a user
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import validateCredentials from "@/lib/validCredentials"; // helper function to validate the user's credentials and return the user object if valid, or an error response if not
import createSession from "@/lib/createSession"; //helper function to create session token for user
import { loginTotal } from "@/lib/metrics";
import { withMetrics } from "@/lib/withMetrics";

/**
 * brief - checks the user's sign-in credentials, creates a session if valid, and returns an appropriate response
 * @param req - the incoming HTTP request containing the user's sign-in credentials in JSON format
 * @returns a JSON response indicating success or failure of the sign-in attempt, and sets a session cookie if successful
 */
export const POST = withMetrics("/api/login", async function POST(req: Request) {
  let body: any;

  // 1. Safely parse JSON from the request
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  // 2. Extract each expected field
  const username_email = body.username_email;
  const password = body.password;

  // 3. Validate that all required fields are provided
  if (typeof username_email !== "string") {
    return NextResponse.json(
      { error: "Username or email is required and must be a string" },
      { status: 400 }
    );
  }

  if (typeof password !== "string") {
    return NextResponse.json(
      { error: "Password is required and must be a string" },
      { status: 400 }
    );
  }

  // 4. Try to find the user in the database
  try {
    const user = await validateCredentials(username_email, password);
    if (!user) {
      loginTotal.inc({ success: "false" });
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    if (user instanceof NextResponse) {
      //if validateCredentials returned an error response, we return that response
      return user;
    }
    //5. if credentials are correct and 2FA ISN'T enabled, create session token for user and return success response
    if (!user.twoFactorEnabled) {
      loginTotal.inc({ success: "true" });
      return await createSession(user, false);
    }

    //6. if credentials are correct and 2FA IS enabled, create a session token with a flag indicating that 2FA verification is required, this session will be short-lived and will be used to track the user's login state during the 2FA verification process, the frontend will check for this flag in the response and if it's present, it will redirect the user to the 2FA code input form instead of the dashboard
    loginTotal.inc({ success: "true" });
    const sessionResponse = await createSession(user, true);
    if (sessionResponse instanceof NextResponse) {
      return sessionResponse; //if createSession returned an error response, we return that response
    }
    return sessionResponse; //if createSession was successful, it will return a response with the session cookie set, we return that response to the frontend
    // return NextResponse.json(
    //   { error: "2FA verification required", twoFactorEnabled: true },
    //   { status: 200 },
    // );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // Handle known Prisma errors (e.g., unique constraint violations)
      return NextResponse.json({ error: "Database error: " + error.message }, { status: 500 });
    }
    // Handle other unexpected errors
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
});
