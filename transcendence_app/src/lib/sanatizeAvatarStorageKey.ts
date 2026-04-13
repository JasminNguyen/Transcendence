import { parseNullableString, RequestValidationError } from "@/lib/requestValidation";

/**
 * Validates avatar storage keys so they remain simple file names and cannot
 * escape the private avatar directory when joined into a filesystem path.
 */
export function parseSafeAvatarStorageKey(value: unknown): string | null {
  if (value === null) {
    return null;
  }

  const storageKey = parseNullableString(value, "Value must be a string");

  if (storageKey === null) {
    return null;
  }

  if (storageKey.startsWith("/")) {
    throw new RequestValidationError("Avatar file name contains invalid path segments");
  }

  if (storageKey.includes("/") || storageKey.includes("\\") || storageKey.includes("..")) {
    throw new RequestValidationError("Avatar file name contains invalid path segments");
  }

  if (storageKey.trim().length === 0) {
    throw new RequestValidationError("Avatar file name must not be empty");
  }

  return storageKey;
}
