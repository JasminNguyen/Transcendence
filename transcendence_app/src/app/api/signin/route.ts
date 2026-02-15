//POST /api/signin - Sign in a user
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import bcrypt from "bcrypt"; //for hash function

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
        const user = await prisma.user.findFirst({ //return the first user row matching the criteria, or null if no match is found
            where: {
                OR: [ //at least one of these must match
                    { username: username_email }, //match rows where username equals the provided username_email
                    { email: username_email.toLowerCase() }, //email gets normalized to lowercase before matching, since we also store it in lowercase in the db
                ],
            },
        });
        
        if (!user) {
            return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
        }
        // 5. Check if the password is correct
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
        }
        
        // 6. If everything is valid, return a success response (you would normally also create a session or token here)
        return NextResponse.json({ message: "Sign in successful" });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            // Handle known Prisma errors (e.g., unique constraint violations)
            return NextResponse.json({ error: "Database error: " + error.message }, { status: 500 });
        }
        // Handle other unexpected errors
        return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
    }
}