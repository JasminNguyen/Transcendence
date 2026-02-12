import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses

// GET /api/users
export async function GET() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(users);
} 

// POST /api/users
export async function POST(req: Request) {
  let body: any;
  // 1️⃣ Safely parse JSON from the request
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }
  // 2️⃣ Extract each expected field
  const email = body.email;
  const name = body.name;
  const username = body.username;
  const password = body.password;

  // 3️⃣ Validate that all required fields are provided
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

  // 4️⃣ Try to create the user in the database
  try {
    const user = await prisma.user.create({
      data: {
        email: email,
        name: name,
        username: username,
        password: password, // ⚠️ In real apps, hash this before storing
      },
    });

    // 5️⃣ Return the created user with status 201 (Created)
    return NextResponse.json(user, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating user:", error);

    // Safe type narrowing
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

    // 7️⃣ Generic error for anything else
    return NextResponse.json(
      { error: "Could not create user" },
      { status: 500 },
    );
  }
}
