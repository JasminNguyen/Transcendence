/**
 * Frontend-friendly validation rules for user fields.
 *
 * These rules are meant to improve UX by giving the browser enough metadata
 * to catch simple mistakes early. The backend remains the real source of truth
 * and still performs the final validation before data is stored.
 */

/**
 * Small subset of native input attributes reused by user-related forms.
 *
 * Keeping this type narrow makes it easy to share between profile editing now
 * and registration later without coupling it to a specific UI component.
 */
export type UserFieldClientRule = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  title?: string;
  max?: string;
};

/**
 * Formats the current UTC date as `YYYY-MM-DD` for native date inputs.
 *
 * This is used by the date-of-birth rule so the browser can block future dates
 * before the request is sent to the server.
 */
function formatTodayForDateInput(): string {
  const today = new Date();
  const year = today.getUTCFullYear();
  const month = String(today.getUTCMonth() + 1).padStart(2, "0");
  const day = String(today.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Shared browser-side rules for user-related fields.
 *
 * The rule names mirror the field names used in the API and profile config,
 * which keeps the mapping simple and easy to follow for students.
 */
export const userFieldClientRules = {
  username: {
    required: true,
    minLength: 3,
    maxLength: 25,
    pattern: "[A-Za-z0-9._\\-]+",
    title: "Use 3 to 25 letters, numbers, dots, underscores, or hyphens.",
  },
  email: {
    required: true,
    maxLength: 254,
  },
  name: {
    required: true,
    maxLength: 80,
    pattern: ".*\\S.*",
    title: "Name cannot be empty or only spaces.",
  },
  dateOfBirth: {
    max: formatTodayForDateInput(),
  },
  country: {
    maxLength: 80,
    pattern: ".*\\S.*",
    title: "Name cannot be only spaces.",
  },
  city: {
    maxLength: 80,
    pattern: ".*\\S.*",
    title: "Name cannot be only spaces.",
  },
} as const satisfies Record<string, UserFieldClientRule>;
