export class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

export async function parseJsonOrThrow<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new RequestValidationError("Invalid JSON format");
  }
}

export function ensureString(value: unknown, errorMessage: string): string {
  if (typeof value !== "string") {
    throw new RequestValidationError(errorMessage);
  }

  return value;
}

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

export function parseNullableString(value: unknown, errorMessage: string): string | null {
  if (typeof value !== "string") {
    throw new RequestValidationError(errorMessage);
  }

  const trimmedValue = value.trim();
  return trimmedValue === "" ? null : trimmedValue;
}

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