// DELETE /api/users/me — permanently deletes the authenticated user's account and all their content.

import { NextResponse } from "next/server";
import { rm, unlink } from "fs/promises";
import path from "node:path";
import { getAuthenticatedUser } from "@/lib/authCookie";
import validateCredentials from "@/lib/validCredentials";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { shouldUseSecureCookies } from "@/lib/appConfig";

/**
 * DELETE /api/users/me
 *
 * Permanently deletes the authenticated user's account and all content they
 * have contributed. Requires the user's current password for confirmation.
 *
 * Asset file paths (avatar, recipe images) are collected before the transaction
 * because the DB rows that reference them are gone afterward.
 *
 * Deletion order inside the transaction (mandatory due to onDelete: Restrict on Recipe.author):
 *   1. RecipeDraft rows — explicit delete; cascades from RawInput in schema but stated
 *      explicitly so the intent survives a future schema refactor
 *   2. Recipe rows      — must precede user.delete due to onDelete: Restrict on Recipe.author;
 *                         cascades RecipeIngredient, RecipeStep, recipe Asset rows
 *   3. RawInput rows    — onDelete: SetNull would orphan them; deleted explicitly
 *   4. User row         — cascades Session, EmailVerificationToken, RecoveryCode,
 *                         Friendship, FriendRequest, Avatar Asset, liked-recipe join rows
 *
 * The response is returned to the client before disk cleanup runs (fire-and-forget).
 * Disk failures are silently ignored — the DB record is already gone.
 *
 * Note on validateCredentials: this function can return a 403 NextResponse when emailVerified is
 * false, which the guard below would mask as a 401. That branch is unreachable here because a valid
 * session (required to reach this point via getAuthenticatedUser) can only be created after a
 * successful login, which itself requires emailVerified. The instanceof NextResponse check is
 * therefore a defensive guard against a hypothetical future change in session or verification logic.
 *
 * @param req Incoming HTTP request with JSON body `{ password }`.
 * @returns 200 on success, 400 for bad input, 401 for auth/password failure, 500 on unexpected error.
 */
export async function DELETE(req: Request) {
  const isSecureCookie = shouldUseSecureCookies();

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { password?: unknown };
  try {
    body = (await req.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const { password } = body;
  if (typeof password !== "string" || !password) {
    return NextResponse.json({ error: "Password is required" }, { status: 400 });
  }

  const verified = await validateCredentials(user.username, password);
  if (!verified || verified instanceof NextResponse) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const avatarAsset = await prisma.asset.findUnique({
    where: { userAvatarId: user.id },
    select: { storageKey: true },
  });

  const userRecipes = await prisma.recipe.findMany({
    where: { authorId: user.id },
    select: { id: true },
  });

  try {
    await prisma.$transaction([
      prisma.recipeDraft.deleteMany({ where: { rawInput: { createdById: user.id } } }),
      prisma.recipe.deleteMany({ where: { authorId: user.id } }),
      prisma.rawInput.deleteMany({ where: { createdById: user.id } }),
      prisma.user.delete({ where: { id: user.id } }),
    ]);
  } catch (err) {
    logger.error("[DELETE /api/users/me] transaction failed", err);
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }

  const res = NextResponse.json({ message: "Account deleted" }, { status: 200 });
  res.cookies.set("session", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: "lax",
  });

  void (async () => {
    if (avatarAsset) {
      await unlink(path.join(process.cwd(), "public", avatarAsset.storageKey)).catch(() => {});
    }
    for (const { id } of userRecipes) {
      await rm(path.join(process.cwd(), "public", "recipes", String(id)), {
        recursive: true,
        force: true,
      }).catch(() => {});
    }
  })();

  return res;
}
