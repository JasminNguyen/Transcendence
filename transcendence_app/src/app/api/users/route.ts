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
  const dateOfBirth = body.dateOfBirth;
  const country = body.country;
  const city = body.city;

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

  if (typeof country !== "undefined" && typeof country !== "string") {
    return NextResponse.json(
      { error: "Country must be a string" },
      { status: 400 },
    );
  }

  if (typeof city !== "undefined" && typeof city !== "string") {
    return NextResponse.json(
      { error: "City must be a string" },
      { status: 400 },
    );
  }

  let parsedDateOfBirth: Date | undefined;

  if (typeof dateOfBirth === "string" && dateOfBirth.trim() !== "") {
    parsedDateOfBirth = new Date(dateOfBirth);
    if (Number.isNaN(parsedDateOfBirth.getTime())) {
      return NextResponse.json(
        { error: "Date of birth must be a valid date" },
        { status: 400 },
      );
    }
  } else if (typeof dateOfBirth !== "undefined" && dateOfBirth !== null) {
    return NextResponse.json(
      { error: "Date of birth must be a string" },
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
        dateOfBirth: parsedDateOfBirth,
        country: country || undefined,
        city: city || undefined,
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
