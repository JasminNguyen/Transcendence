
import { RequestValidationError, parseNullableString, parseRequiredTrimmedString } from "@/lib/requestValidation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[A-Za-z0-9._-]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function maxLength(value: string, limit: number, label: string) {
    if (value.length > limit) throw new RequestValidationError(`${label} must be at most ${limit} characters`);
}

export function validateUsername(value: unknown): string {
    const username = parseRequiredTrimmedString(value, "Username must be a string", "Username cannot be empty");
    if (username.length < 3) throw new RequestValidationError("Username must be at least 3 characters");
    maxLength(username, 20, "Username");
    if (!USERNAME_REGEX.test(username)) throw new RequestValidationError("Username may only contain letters, numbers, dots, underscores, and hyphens");
    return username;
}

export function validateEmail(value: unknown): string {
    const email = parseRequiredTrimmedString(value, "Email must be a string", "Email cannot be empty").toLowerCase();
    maxLength(email, 254, "Email");
    if (!EMAIL_REGEX.test(email)) throw new RequestValidationError("Email must be a valid email address");
    return email;
}

export function validateName(value: unknown): string {
    const name = parseRequiredTrimmedString(value, "Name must be a string", "Name cannot be empty");
    maxLength(name, 80, "Name");
    return name;
}

export function validateDateOfBirth(value: unknown): Date | null {
    if (typeof value !== "string") throw new RequestValidationError("Date of birth must be a string");
    const trimmed = value.trim();
    if (trimmed === "") return null;
    if (!ISO_DATE_REGEX.test(trimmed)) throw new RequestValidationError("Date of birth must be in YYYY-MM-DD format");
    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) throw new RequestValidationError("Date of birth must be a valid date");
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (parsed > today) throw new RequestValidationError("Date of birth cannot be in the future");
    return parsed;
}

export function validateOptionalLocation(value: unknown, label: "Country" | "City"): string | null {
    const parsed = parseNullableString(value, `${label} must be a string`);
    if (parsed === null) return null;
    maxLength(parsed, 80, label);
    return parsed;
}