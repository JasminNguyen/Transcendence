/**
 * Error used to signal invalid request payload content.
 */
export class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

/**
 * Parses a JSON request body and throws a validation error on malformed JSON.
 *
 * @param req Incoming HTTP request.
 * @returns Parsed JSON payload cast to the requested type.
 * @throws RequestValidationError When the request body is not valid JSON.
 */
export async function parseJsonOrThrow<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new RequestValidationError("Invalid JSON format");
  }
}

/**
 * Ensures the given value is a string.
 *
 * @param value Value to validate.
 * @param errorMessage Error message for invalid type.
 * @returns The original string value.
 * @throws RequestValidationError When the value is not a string.
 */
export function ensureString(value: unknown, errorMessage: string): string {
  if (typeof value !== "string") {
    throw new RequestValidationError(errorMessage);
  }

  return value;
}

/**
 * Ensures the given value is either undefined/null or a string.
 *
 * @param value Value to validate.
 * @param errorMessage Error message for invalid type.
 * @returns The string value when present, otherwise undefined.
 * @throws RequestValidationError When the value is present but not a string.
 */
export function ensureOptionalString(
  value: unknown,
  errorMessage: string,
): string | undefined {
  if (typeof value === "undefined" || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new RequestValidationError(errorMessage);
  }

  return value;
}

/**
 * Parses an optional date string into a Date instance.
 *
 * @param value Value to parse.
 * @param typeErrorMessage Error message when value type is invalid.
 * @param invalidErrorMessage Error message when date parsing fails.
 * @returns Parsed Date, or undefined when value is missing/empty.
 * @throws RequestValidationError When the value type is invalid or date parsing fails.
 */
export function parseOptionalDateString(
  value: unknown,
  typeErrorMessage: string,
  invalidErrorMessage: string,
): Date | undefined {
  if (typeof value === "undefined" || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new RequestValidationError(typeErrorMessage);
  }

  if (value.trim() === "") {
    return undefined;
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new RequestValidationError(invalidErrorMessage);
  }

  return parsedDate;
}

/**
 * Parses a string and normalizes empty content to null.
 *
 * @param value Value to parse.
 * @param errorMessage Error message for invalid type.
 * @returns Trimmed string or null when empty.
 * @throws RequestValidationError When the value is not a string.
 */
export function parseNullableString(value: unknown, errorMessage: string): string | null {
  if (typeof value !== "string") {
    throw new RequestValidationError(errorMessage);
  }

  const trimmedValue = value.trim();
  return trimmedValue === "" ? null : trimmedValue;
}

/**
 * Parses a required non-empty trimmed string.
 *
 * @param value Value to parse.
 * @param typeErrorMessage Error message for invalid type.
 * @param emptyErrorMessage Error message when trimmed value is empty.
 * @returns Non-empty trimmed string.
 * @throws RequestValidationError When the value is not a string or is empty after trimming.
 */
export function parseRequiredTrimmedString(
  value: unknown,
  typeErrorMessage: string,
  emptyErrorMessage: string,
): string {
  const parsedValue = parseNullableString(value, typeErrorMessage);
  if (!parsedValue) {
    throw new RequestValidationError(emptyErrorMessage);
  }

  return parsedValue;
}

/**
 * Parses a nullable date string into a Date instance.
 *
 * @param value Value to parse.
 * @param typeErrorMessage Error message when value type is invalid.
 * @param invalidErrorMessage Error message when date parsing fails.
 * @returns Parsed Date or null when the input is empty.
 * @throws RequestValidationError When the value is not a string or is not a valid date.
 */
export function parseNullableDateString(
  value: unknown,
  typeErrorMessage: string,
  invalidErrorMessage: string,
): Date | null {
  if (typeof value !== "string") {
    throw new RequestValidationError(typeErrorMessage);
  }

  const trimmedValue = value.trim();
  if (trimmedValue === "") {
    return null;
  }

  const parsedDate = new Date(trimmedValue);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new RequestValidationError(invalidErrorMessage);
  }

  return parsedDate;
}