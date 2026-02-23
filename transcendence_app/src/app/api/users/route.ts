import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import bcrypt from "bcrypt"; //for hashing passwords before storing them in the database, and for comparing hashed passwords during login

// GET /api/users - Get all users, ordered by creation date (newest first), don't return passwords
export async function GET() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      createdAt: true,
      // password: false (implicitly excluded)
    },
  });

  return NextResponse.json(users);
}
// POST /api/users - Create a new user
export async function POST(req: Request) {
  let body: any;
  // 1. Safely parse JSON from the request
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }
  // 2. Extract each expected field
  const email = body.email;
  const name = body.name;
  const username = body.username;
  const password = body.password;

  // 3. Validate that all required fields are provided
  if (typeof email !== "string") {
    return NextResponse.json(
      { error: "Email is required and must be a string" },
      { status: 400 },
    );
  }

  if (typeof name !== "string") {
    return NextResponse.json(
      { error: "Name is required and must be a string" },
      { status: 400 },
    );
  }

  if (typeof username !== "string") {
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

  // 4. Hash the password
  const hashedPassword = await bcrypt.hash(password, 10); // 10 is the rounds (how many times the pw will get hashed, more rounds = more secure but also more time consuming)

  // 5. Try to create the user in the database
  try {
    const user = await prisma.user.create({
      data: {
        email: email,
        name: name,
        username: username,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        name: true,
        username: true,
        createdAt: true,
        updatedAt: true,
        // password intentionally omitted
      },
    });

    // 6. Return the created user with status 201 (Created)
    return NextResponse.json(user, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating user:", error);

    // 7. Safe type narrowing
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        // Unique constraint failed
        const fields = error.meta?.target || [];
        return NextResponse.json(
          { error: "Duplicate field(s) found", fields },
          { status: 409 },
        );
      }
    }

    // 8. Generic error for anything else
    return NextResponse.json(
      { error: "Could not create user" },
      { status: 500 },
    );
  }
}




