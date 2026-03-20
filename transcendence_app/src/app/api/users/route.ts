import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import bcrypt from "bcrypt"; //for hashing passwords before storing them in the database, and for comparing hashed passwords during login
import { signupTotal } from "@/lib/metrics";
import { withMetrics } from "@/lib/withMetrics";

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
export const POST = withMetrics("/api/users", async function POST(req: Request) {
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
  const passwordLength = typeof password === "string" ? password.length : 0;
  const dateOfBirth = body.dateOfBirth;
  const country = body.country;
  const city = body.city;

  // 3. Validate that all required fields are provided
  const normalizedEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (typeof email !== "string") {
    return NextResponse.json({ error: "Email is required and must be a string" }, { status: 400 });
  }

  if (!emailRegex.test(normalizedEmail)) {
    return NextResponse.json({ error: "Email must be a valid email address" }, { status: 400 });
  }

  if (typeof name !== "string") {
    return NextResponse.json({ error: "Name is required and must be a string" }, { status: 400 });
  }

  if (typeof username !== "string") {
    return NextResponse.json(
      { error: "Username is required and must be a string" },
      { status: 400 }
    );
  }

  if (typeof password !== "string") {
    return NextResponse.json(
      { error: "Password is required and must be a string" },
      { status: 400 }
    );
  }

  if (passwordLength < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters long" },
      { status: 400 }
    );
  }

  if (typeof country !== "undefined" && typeof country !== "string") {
    return NextResponse.json({ error: "Country must be a string" }, { status: 400 });
  }

  if (typeof city !== "undefined" && typeof city !== "string") {
    return NextResponse.json({ error: "City must be a string" }, { status: 400 });
  }

  let parsedDateOfBirth: Date | undefined;

  if (typeof dateOfBirth === "string" && dateOfBirth.trim() !== "") {
    parsedDateOfBirth = new Date(dateOfBirth);
    if (Number.isNaN(parsedDateOfBirth.getTime())) {
      return NextResponse.json({ error: "Date of birth must be a valid date" }, { status: 400 });
    }
  } else if (typeof dateOfBirth !== "undefined" && dateOfBirth !== null) {
    return NextResponse.json({ error: "Date of birth must be a string" }, { status: 400 });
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
        dateOfBirth: parsedDateOfBirth,
        country: country || undefined,
        city: city || undefined,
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
    signupTotal.inc();
    return NextResponse.json(user, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating user:", error);

    // 7. Safe type narrowing
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        // Unique constraint failed
        const fields = error.meta?.target || [];
        return NextResponse.json({ error: "Duplicate field(s) found", fields }, { status: 409 });
      }
    }

    // 8. Generic error for anything else
    return NextResponse.json({ error: "Could not create user" }, { status: 500 });
  }
});
