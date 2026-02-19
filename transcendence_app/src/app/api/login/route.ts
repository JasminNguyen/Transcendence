//POST /api/login - Log in a user
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import validateCredientials from "@/lib/validCredentials"; // helper function to validate the user's credentials and return the user object if valid, or an error response if not
import createSession from "@/lib/createSession" //helper function to create session token for user

/**
 * brief - checks the user's sign-in credentials, creates a session if valid, and returns an appropriate response
 * @param req - the incoming HTTP request containing the user's sign-in credentials in JSON format
 * @returns a JSON response indicating success or failure of the sign-in attempt, and sets a session cookie if successful
 */
export async function POST(req: Request) {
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
            { status: 400 },
        );
    }

    if (typeof password !== "string") {
        return NextResponse.json(
            { error: "Password is required and must be a string" },
            { status: 400 },
        );
    }
    
    // 4. Try to find the user in the database
    try {
    const user = await validateCredientials(username_email, password);
    if (!user) {
        return NextResponse.json(
          { error: "Invalid username or password" },
          { status: 401 },
        );
    }
    //5. if credentials are correct, create session token for user and return success response
    return await createSession(user);

    } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // Handle known Prisma errors (e.g., unique constraint violations)
        return NextResponse.json({ error: "Database error: " + error.message }, { status: 500 });
    }
    // Handle other unexpected errors
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}
