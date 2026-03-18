import { prisma } from "@/lib/prisma"; //gives us the Prisma database client that was defined in another file, so we can talk to the db from here
import { Prisma } from "@prisma/client"; //importing prisma types/errors for better error handling
import { NextResponse } from "next/server"; //helper object from Next.js that helps us send HTTP responses
import bcrypt from "bcrypt"; //for hash function
import crypto from "crypto"; //for generating verification tokens
import sha256 from "@/lib/crypto"; //for hashing verification tokens
import { sendVerificationEmail } from "@/lib/email/sendEmail"; //for sending verification emails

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
        email: email.toLowerCase().trim(), // normalize to lowercase for consistent lookups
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

    // 6. Create an e-mail verification token (valid for 24 hours)
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.emailVerificationToken.create({
      data: { tokenHash, userId: user.id, expiresAt },
    });

    // 7. Send the verification e-mail (non-blocking — failure is logged, not thrown)
    sendVerificationEmail(user.email, rawToken).catch((err) =>
      console.error("Failed to send verification email:", err)
    );

    // 8. Return the created user with status 201 (Created)
    return NextResponse.json(user, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating user:", error);

    // 7. Safe type narrowing
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2002") {
        // Unique constraint failed
        const fields = prismaError.meta?.target || [];
        return NextResponse.json({ error: "Duplicate field(s) found", fields }, { status: 409 });
      }
    }

    // 8. Generic error for anything else
    return NextResponse.json({ error: "Could not create user" }, { status: 500 });
  }
}
