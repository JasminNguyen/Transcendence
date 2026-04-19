/**
 * Validation helpers for POST /api/users.
 *
 * This module has one main job: check incoming request data before a user is
 * created in the database. It returns a typed success result when the payload
 * is valid, or a structured error object when something is missing or invalid.
 *
 * The goal is to keep validation logic out of route handlers so the route file
 * stays short, readable, and easier to test. Field-specific rules are reused
 * from shared helpers so signup and profile updates follow the same rules.
 */

import { RequestValidationError } from "@/lib/requestValidation";
import {
  validateDateOfBirth,
  validateEmail,
  validateName,
  validateOptionalLocation,
  validateUsername,
} from "@/lib/userFieldValidation";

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
export function validateCreateUserInput(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {
      ok: false,
      error: { message: "Request body must be a JSON object", status: 400 },
    };
  }

  const payload = body as Record<string, unknown>;
  const email = payload.email;
  const name = payload.name;
  const username = payload.username;
  const password = payload.password;
  const dateOfBirth = payload.dateOfBirth;
  const country = payload.country;
  const city = payload.city;

  // Password stays local to signup validation because profile updates do not
  // use this rule set and passwords should not be trimmed automatically.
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

  try {
    const normalizedEmail = validateEmail(email);
    const normalizedName = validateName(name);
    const normalizedUsername = validateUsername(username);

    let parsedDateOfBirth: Date | undefined;
    if (typeof dateOfBirth !== "undefined" && dateOfBirth !== null) {
      parsedDateOfBirth = validateDateOfBirth(dateOfBirth) ?? undefined;
    }

    const normalizedCountry =
      typeof country === "undefined"
        ? undefined
        : (validateOptionalLocation(country, "Country") ?? undefined);

    const normalizedCity =
      typeof city === "undefined"
        ? undefined
        : (validateOptionalLocation(city, "City") ?? undefined);

    return {
      ok: true,
      data: {
        email: normalizedEmail,
        name: normalizedName,
        username: normalizedUsername,
        password,
        dateOfBirth: parsedDateOfBirth,
        country: normalizedCountry,
        city: normalizedCity,
      },
    };
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return {
        ok: false,
        error: { message: error.message, status: 400 },
      };
    }

    throw error;
  }
}
