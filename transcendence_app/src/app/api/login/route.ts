//POST /api/signin - Sign in a user
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import bcrypt from "bcrypt"; //for hash function
import crypto from "crypto"; //for random byte generation and hashing

/**
 * brief - hashes the input string using SHA-256 and returns the hexadecimal representation of the hash
 * @param input - the string to be hashed
 * @returns a hexadecimal string representing the SHA-256 hash of the input
 */
function sha256(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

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
            { error: "Username is required and must be a string" },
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
      const user = await prisma.user.findFirst({
        //return the first user row matching the criteria, or null if no match is found
        where: {
          OR: [
            //at least one of these must match
            { username: username_email }, //match rows where username equals the provided username_email
            { email: username_email.toLowerCase() }, //email gets normalized to lowercase before matching, since we also store it in lowercase in the db
          ],
        },
      });

      if (!user) {
        return NextResponse.json(
          { error: "Invalid username or password" },
          { status: 401 },
        );
      }
      // 5. Check if the password is correct
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return NextResponse.json(
          { error: "Invalid username or password" },
          { status: 401 },
        );
      }
      //////////IF PASSWORD IS CORRECT, CREATE A SESSION FOR THE USER/////////////

      // create session token (to make the user stay logged in across requests), token will be used by the browser in future request to identify the user
      const sessionToken = crypto.randomBytes(32).toString("hex"); // creates a random string/pw 
      const tokenHash = sha256(sessionToken); //this random pw will be stored in the db as a hash

      // Set expiry (7 days here)
      //const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const expiresAt = new Date(Date.now() + 60 * 1000); // for testing, set expiry to 1 minute
      
      // Store the session in the db (the session is connected to the user)
      await prisma.session.create({
         data: {
           tokenHash,
           userId: user.id,
           expiresAt,
         },
       });

      
      // 6. If everything is valid, return a success response and set the session cookie
      const response = NextResponse.json(
        { message: "Sign in successful" },
        { status: 200 },
      );

      response.cookies.set("session", sessionToken, {
        httpOnly: true, //javascript is not allowed to access this cookie, only the browser can send it with requests, this is important for security to prevent XSS attacks (js injection)
        secure: false, //  cookie sent over HTTPS only -> right now set to false for local dev 
        sameSite: "lax", //cookie is sent on same-site requests which prevents CSRF attacks (request from another site), but still sent on top-level navigation to allow normal login flow 
        path: "/",
        expires: expiresAt,
      });

      return response;

    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            // Handle known Prisma errors (e.g., unique constraint violations)
            return NextResponse.json({ error: "Database error: " + error.message }, { status: 500 });
        }
        // Handle other unexpected errors
        return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
    }
}