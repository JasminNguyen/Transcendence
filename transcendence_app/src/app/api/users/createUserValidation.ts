/**
 * Validation helpers for POST /api/users.
 *
 * This module has one main job: check incoming request data before a user is
 * created in the database. It returns a typed success result when the payload
 * is valid, or a structured error object when something is missing or invalid.
 *
 * The goal is to keep validation logic out of route handlers so the route file
 * stays short, readable, and easier to test.
 */

/**
 * Standard error shape returned when payload validation fails.
 */
type ValidationError = {
  message: string;
  status: number;
};

/**
 * Normalized and validated payload required to create a user.
 */
export type ValidatedCreateUserInput = {
  email: string;
  name: string;
  username: string;
  password: string;
  dateOfBirth?: Date;
  country?: string;
  city?: string;
};

/**
 * Union type used by validation functions.
 * - ok: true  -> validated payload is available in data
 * - ok: false -> error information is available in error
 */
type ValidationResult =
  | {
      ok: true;
      data: ValidatedCreateUserInput;
    }
  | {
      ok: false;
      error: ValidationError;
    };

/**
 * Validates and normalizes the create-user request payload.
 *
 * @param body Raw request body from the HTTP handler.
 * @returns A success result with normalized data, or a typed validation error.
 */
export function validateCreateUserInput(body: any): ValidationResult {
  const email = body.email;
  const name = body.name;
  const username = body.username;
  const password = body.password;
  const dateOfBirth = body.dateOfBirth;
  const country = body.country;
  const city = body.city;

  if (typeof email !== "string") {
    return { ok: false, error: { message: "Email is required and must be a string", status: 400 } };
  }
  
  const normalizedEmail = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalizedEmail)) {
    return { ok: false, error: { message: "Email must be a valid email address", status: 400 } };
  }

  if (typeof name !== "string") {
    return { ok: false, error: { message: "Name is required and must be a string", status: 400 } };
  }

  if (typeof username !== "string") {
    return {
      ok: false,
      error: { message: "Username is required and must be a string", status: 400 },
    };
  }

  if (typeof password !== "string") {
    return {
      ok: false,
      error: { message: "Password is required and must be a string", status: 400 },
    };
  }

  if (password.length < 6) {
    return {
      ok: false,
      error: { message: "Password must be at least 6 characters long", status: 400 },
    };
  }

  if (typeof country !== "undefined" && typeof country !== "string") {
    return { ok: false, error: { message: "Country must be a string", status: 400 } };
  }

  if (typeof city !== "undefined" && typeof city !== "string") {
    return { ok: false, error: { message: "City must be a string", status: 400 } };
  }

  let parsedDateOfBirth: Date | undefined;
  if (typeof dateOfBirth === "string" && dateOfBirth.trim() !== "") {
    parsedDateOfBirth = new Date(dateOfBirth);
    if (Number.isNaN(parsedDateOfBirth.getTime())) {
      return {
        ok: false,
        error: { message: "Date of birth must be a valid date", status: 400 },
      };
    }
  } else if (typeof dateOfBirth !== "undefined" && dateOfBirth !== null) {
    return { ok: false, error: { message: "Date of birth must be a string", status: 400 } };
  }

  return {
    ok: true,
    data: {
      email: normalizedEmail,
      name,
      username,
      password,
      dateOfBirth: parsedDateOfBirth,
      country: country || undefined,
      city: city || undefined,
    },
  };
}
