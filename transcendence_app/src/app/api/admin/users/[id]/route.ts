import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminUser } from "@/lib/authCookie";

type RouteParams = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/users/[id]
 *
 * Updates the role of the specified user.
 * Restricted to admin users only.
 * An admin cannot change their own role.
 *
 * Request body: `{ role: "USER" | "ADMIN" }`
 *
 * @returns JSON with the updated user, or an error payload.
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  const admin = await getAdminUser();

  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  if (admin.id === id) {
    return NextResponse.json({ error: "Admins cannot change their own role" }, { status: 400 });
  }

  let body: { role?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const { role } = body;

  if (role !== "USER" && role !== "ADMIN") {
    return NextResponse.json({ error: "Role must be USER or ADMIN" }, { status: 400 });
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, username: true, email: true, role: true },
    });

    return NextResponse.json(updatedUser);
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Could not update user" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/users/[id]
 *
 * Deletes the specified user.
 * Restricted to admin users only.
 * An admin cannot delete their own account.
 *
 * @returns 204 No Content on success, or an error payload.
 */
export async function DELETE(_req: Request, { params }: RouteParams) {
  const admin = await getAdminUser();

  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  if (admin.id === id) {
    return NextResponse.json({ error: "Admins cannot delete their own account" }, { status: 400 });
  }

  try {
    await prisma.user.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Could not delete user" }, { status: 500 });
  }
}
