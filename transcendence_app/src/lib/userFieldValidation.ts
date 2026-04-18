
import {
  RequestValidationError,
  parseNullableString,
  parseRequiredTrimmedString,
} from "@/lib/requestValidation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[A-Za-z0-9._-]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Rejects strings that are longer than the allowed limit.
 *
 * @param value Already parsed string value to check.
 * @param limit Maximum number of characters allowed.
 * @param label Field name used in the validation error message.
 * @throws RequestValidationError When the value is too long.
 */
function maxLength(value: string, limit: number, label: string) {
  if (value.length > limit) {
    throw new RequestValidationError(`${label} must be at most ${limit} characters`);
  }
}

/**
 * Validates a username coming from the profile form.
 *
 * Rules:
 * - value must be a string
 * - surrounding whitespace is trimmed
 * - username cannot be empty
 * - minimum length is 3 characters
 * - maximum length is 20 characters
 * - only letters, numbers, dots, underscores, and hyphens are allowed
 *
 * @param value Raw request value to validate.
 * @returns Normalized username ready to store in the database.
 * @throws RequestValidationError When the username fails any rule.
 */
export function validateUsername(value: unknown): string {
  const username = parseRequiredTrimmedString(
    value,
    "Username must be a string",
    "Username cannot be empty"
  );

  if (username.length < 3) {
    throw new RequestValidationError("Username must be at least 3 characters");
  }

  maxLength(username, 20, "Username");

  if (!USERNAME_REGEX.test(username)) {
    throw new RequestValidationError(
      "Username may only contain letters, numbers, dots, underscores, and hyphens"
    );
  }

  return username;
}

/**
 * Validates and normalizes an email address.
 *
 * The helper trims the input first and converts it to lowercase so the app
 * stores emails in a consistent format.
 *
 * @param value Raw request value to validate.
 * @returns Normalized lowercase email address.
 * @throws RequestValidationError When the email is missing, too long, or invalid.
 */
export function validateEmail(value: unknown): string {
  const email = parseRequiredTrimmedString(
    value,
    "Email must be a string",
    "Email cannot be empty"
  ).toLowerCase();

  maxLength(email, 254, "Email");

  if (!EMAIL_REGEX.test(email)) {
    throw new RequestValidationError("Email must be a valid email address");
  }

  return email;
}

/**
 * Validates the user's display name.
 *
 * For now the rules stay simple: it must be a non-empty string after trimming
 * and it must fit within the database-friendly length limit.
 *
 * @param value Raw request value to validate.
 * @returns Trimmed display name.
 * @throws RequestValidationError When the name is missing or too long.
 */
export function validateName(value: unknown): string {
  const name = parseRequiredTrimmedString(value, "Name must be a string", "Name cannot be empty");
  maxLength(name, 80, "Name");
  return name;
}

/**
 * Validates a date of birth sent as a `YYYY-MM-DD` string.
 *
 * An empty string is treated as "no date selected", so the function returns
 * `null` in that case. Valid dates are converted to a `Date` at midnight UTC
 * to avoid accidental timezone shifts.
 *
 * @param value Raw request value to validate.
 * @returns Parsed date or `null` when the field is intentionally cleared.
 * @throws RequestValidationError When the value is not a string, has the wrong
 * format, is not a real date, or points to a future date.
 */
export function validateDateOfBirth(value: unknown): Date | null {
  if (typeof value !== "string") {
    throw new RequestValidationError("Date of birth must be a string");
  }

  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }

  if (!ISO_DATE_REGEX.test(trimmed)) {
    throw new RequestValidationError("Date of birth must be in YYYY-MM-DD format");
  }

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new RequestValidationError("Date of birth must be a valid date");
  }

  // JavaScript can auto-correct impossible dates like 2024-02-31 to 2024-03-02,
  // so we compare the parsed ISO date back to the original input.
  if (parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new RequestValidationError("Date of birth must be a valid date");
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (parsed > today) {
    throw new RequestValidationError("Date of birth cannot be in the future");
  }

  return parsed;
}

/**
 * Validates optional text fields such as country and city.
 *
 * Empty strings are normalized to `null`, which makes it easy for the route to
 * clear the value in the database. Non-empty values are trimmed and length-checked.
 *
 * @param value Raw request value to validate.
 * @param label Field name used in the validation error message.
 * @returns Trimmed string value or `null` when the field is empty.
 * @throws RequestValidationError When the value is not a string or is too long.
 */
export function validateOptionalLocation(value: unknown, label: "Country" | "City"): string | null {
  const parsed = parseNullableString(value, `${label} must be a string`);

  if (parsed === null) {
    return null;
  }

  maxLength(parsed, 80, label);
  return parsed;
}
