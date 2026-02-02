
import { prisma } from "@/lib/prisma";

// GET /api/users
export async function GET() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
  });
  return Response.json(users);
} 

//POST /api/users
export async function POST(req: Request) {
  const body = await req.json();

  if (!body?.email || typeof body.email !== "string") {
    return Response.json({ error: "email is required" }, { status: 400 });
  }

  try {
    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: typeof body.name === "string" ? body.name : null,
        name2: typeof body.name2 === "string" ? body.name2 : null,
      },
    });

    return Response.json(user, { status: 201 });
  } catch (e: any) {
    console.error("CREATE USER ERROR:", e);

    // Prisma "known" errors (z.B. unique constraint)
    if (e?.code === "P2002") {
      return Response.json(
        { error: "email already exists", meta: e.meta },
        { status: 409 },
      );
    }

    return Response.json(
      { error: "could not create user", detail: e?.message ?? String(e) },
      { status: 500 },
    );
  }
}
