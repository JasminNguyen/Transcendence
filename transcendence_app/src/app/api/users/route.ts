/**
 * Users API route handlers.
 *
 * Responsibilities:
 * - `GET`: returns a filtered/selectable user list with total count metadata.
 * - `POST`: validates and creates a new user with hashed password storage.
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { buildUserSelect, buildUserWhere } from "./builders";
import { controlQuery, errorInput } from "./control";
import { validateCreateUserInput } from "./createUserValidation";
import { getAuthenticatedUser } from "@/lib/authCookie";
import { logger } from "@/lib/logger";
import { rotateVerificationToken } from "@/lib/email/verificationToken";
import { sendVerificationEmail } from "@/lib/email/sendEmail";
import { signupTotal } from "@/lib/metrics";
import { parseJsonOrThrow, RequestValidationError } from "@/lib/requestValidation";
import { withMetrics } from "@/lib/withMetrics";
import { buildDuplicateUserMessage } from "./duplicate-user-message";

/**
 * Handles `GET /api/users`.
 *
 * Parses query parameters, validates requested filters/fields,
 * and returns matching users ordered by newest creation date.
 * If parameter `scope=browse` is provided, it excludes the logged-in user and their friends from results.
 * Also already requested friendships are excluded from the browse scope.
 * With parameter scope=all, no additional filtering is applied beyond client-provided filters.
 *
 * TO CONSIDER:
 * if project becomes bigger, query efficiency might become a concern,
 * as currently we run two separate queries (findMany + count)
 * which can lead to inconsistencies if data changes between the two queries.
 * In that case, we could consider using `prisma.$transaction` to run both queries in a single transaction,
 * ensuring data consistency and potentially improving performance.
 *
 * @param req Incoming request carrying query parameters.
 * @returns JSON payload with `users` and `total`, or `400` for invalid query input.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  // Alternative parsing approach if needed:
  // const requestUrl = new URL(req.url);
  // const queryParams = requestUrl.searchParams;

  if (!controlQuery(searchParams)) {
    return errorInput();
  }

  const select = buildUserSelect(searchParams.get("selectedFields"));
  const clientWhere = buildUserWhere(searchParams);

  const scope = searchParams.get("scope");
  let where: Prisma.UserWhereInput | undefined = clientWhere;

  if (scope === "browse") {
    const loggedInUser = await getAuthenticatedUser();

    if (!loggedInUser) {
      return NextResponse.json({ error: "Unauthorized user" }, { status: 401 });
    }

    const browseWhere: Prisma.UserWhereInput = {
      AND: [
        { id: { not: loggedInUser.id } },
        { emailVerified: true },
        // Exclude accepted friendships.
        // We exclude both directions to be robust as friendships can be stored with the current user as either userIdA or userIdB.
        { friendsOf: { none: { userIdA: loggedInUser.id } } },
        { friends: { none: { userIdB: loggedInUser.id } } },
        // Exclude pending friend requests in one directions. This means that if user A has sent a friend request to user B,
        // then user A should not see user B in the browse users list, but user B should still see user A in the browse users list
        // until user B accepts the friend request from user A.
        // This is a design choice to allow users to discover and accept incoming friend requests through the browse users list.
        { friendRequestsReceived: { none: { requesterId: loggedInUser.id } } },
      ],
    };

    // where = clientWhere ? { AND: [clientWhere, browseWhere] } : browseWhere;
    // Combine clientWhere and browseWhere with AND if clientWhere exists, otherwise use browseWhere only
    if (clientWhere) {
      where = { AND: [clientWhere, browseWhere] };
    } else {
      where = browseWhere;
    }
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select,
  });

  const total = await prisma.user.count({ where });

  return NextResponse.json({ users, total });
}

/**
 * Handles `POST /api/users`.
 *
 * Validates and normalizes request payload, hashes the password,
 * creates the user, and returns a public user projection.
 *
 * @param req Incoming request containing user registration data.
 * @returns Created user (`201`) or validation/conflict/server error response.
 */
export const POST = withMetrics("/api/users", async function POST(req: Request) {
  let body: unknown;
  // Parse JSON through the shared request helper so malformed bodies are
  // handled the same way across API routes.
  try {
    body = await parseJsonOrThrow<unknown>(req);
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
  }

  const validatedInput = validateCreateUserInput(body);
  if (!validatedInput.ok) {
    return NextResponse.json(
      { error: validatedInput.error.message },
      { status: validatedInput.error.status }
    );
  }
  const { email, name, username, password, dateOfBirth, country, city } = validatedInput.data;

  // Hash the password before storing credentials.
  const hashedPassword = await bcrypt.hash(password, 10); // 10 is the rounds (how many times the pw will get hashed, more rounds = more secure but also more time consuming)

  // Create the user and return only public fields.
  let user;
  try {
    user = await prisma.user.create({
      data: {
        email: email,
        name: name,
        username: username,
        dateOfBirth,
        country,
        city,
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
  } catch (error: unknown) {
    logger.error("Error creating user:", error);

    // Detect duplicate-field conflicts from Prisma.
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2002") {
        const duplicateConflict = buildDuplicateUserMessage(prismaError.meta?.target);
        return NextResponse.json(
          { error: duplicateConflict.message, fields: duplicateConflict.fields },
          { status: 409 }
        );
      }
    }

    // Generic fallback for unexpected failures.
    return NextResponse.json({ error: "Could not create user" }, { status: 500 });
  }

  // Token rotation and email are non-critical: a failure here must never turn a
  // successful signup into a 500, as the user record already exists and the
  // client can trigger a resend.
  try {
    const rawToken = await rotateVerificationToken(user.id);
    sendVerificationEmail(user.email, rawToken).catch((err) =>
      logger.error("Failed to send verification email on registration:", err)
    );
  } catch (err) {
    logger.error("Failed to create verification token on registration:", err);
  }

  // Return the created user with status 201 (Created).
  signupTotal.inc();
  return NextResponse.json(user, { status: 201 });
});
