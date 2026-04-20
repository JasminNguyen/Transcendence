import type { FieldConfig } from "@/components/user/ProfileSection";
import { userFieldClientRules } from "@/lib/userFieldClientRules";

// ============================================================================
// Field Configurations - Page-specific data defining what fields to show
// ============================================================================

function isDateOrDateString(value: unknown): value is Date | string {
  return value instanceof Date || typeof value === "string";
}

/**
 * Normalize Date values into YYYY-MM-DD strings for date inputs.
 *
 * Why this is needed:
 * - HTML date inputs expect a string in the format "YYYY-MM-DD".
 * - Databases / APIs often store dates as ISO strings, timestamps, or Date objects.
 */
export const formatDateInput = (value: unknown): string => {
  if (!value) return "";

  if (!isDateOrDateString(value)) return "";

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
};

/**
 * Fields shown in the "Account Information" section.
 *
 * The shared client rules keep the profile page aligned with the same
 * validation expectations used elsewhere in the app.
 */
export const privateDataFields: FieldConfig[] = [
  {
    label: "Username",
    name: "username",
    placeholder: "janedoe",
    ...userFieldClientRules.username,
  },
  {
    label: "Email",
    name: "email",
    type: "email",
    placeholder: "you@example.com",
    ...userFieldClientRules.email,
  },
  {
    label: "Name",
    name: "name",
    placeholder: "Jane Doe",
    ...userFieldClientRules.name,
  },
];

/**
 * Optional personal information fields.
 *
 * TODO: think about privacy settings
 */
export const personalInfoFields: FieldConfig[] = [
  {
    label: "Date of birth",
    labelInfo: "Used for age-related features. Leave empty if you prefer not to share it.",
    name: "dateOfBirth",
    type: "date",
    formatter: formatDateInput,
    placeholder: "YYYY-MM-DD",
    ...userFieldClientRules.dateOfBirth,
  },
  {
    label: "Country",
    name: "country",
    placeholder: "e.g. France",
    ...userFieldClientRules.country,
  },
  {
    label: "City",
    name: "city",
    placeholder: "e.g. Lyon",
    ...userFieldClientRules.city,
  },
];

/**
 * User preference fields
 *
 * TODO:
 * (1) think about privacy settings
 *
 */
export const preferencesFields: FieldConfig[] = [];
