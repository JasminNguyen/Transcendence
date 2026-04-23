/**
 * Helpers for user unique-conflict messages.
 *
 * This module converts Prisma unique-constraint metadata into
 * user-friendly error text for user-related API responses.
 */

/**
 * Human-readable labels for known unique user fields.
 */
const UNIQUE_FIELD_LABELS: Record<string, string> = {
  email: "email address",
  username: "username",
  id: "account",
};

/**
 * Builds a friendly error message from Prisma's unique-conflict target fields.
 *
 * @param target Prisma metadata (`error.meta?.target`) from a P2002 error.
 * @returns Message and normalized list of conflicting fields.
 */
export function buildDuplicateUserMessage(target: unknown): { message: string; fields: string[] } {
  const fields =
    typeof target === "string"
      ? [target]
      : Array.isArray(target)
        ? target.filter((value): value is string => typeof value === "string")
        : [];

  const labels = fields
    .map((field) => UNIQUE_FIELD_LABELS[field] ?? field)
    .filter((label, index, all) => all.indexOf(label) === index);

  if (labels.length === 1) {
    const label = labels[0];
    return {
      message: `There is already a user registered with this ${label}. Please choose another ${label}.`,
      fields,
    };
  }

  if (labels.length > 1) {
    return {
      message: `There is already a user registered with this ${labels.join(" or ")}. Please choose another value.`,
      fields,
    };
  }

  return {
    message: "This email address or username is already in use. Please choose another one.",
    fields,
  };
}
