import type { FieldConfig } from "@/components/user/ProfileSection";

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
 * Required private data fields from registration
 * 
 */
export const privateDataFields: FieldConfig[] = [
  { label: "Username", name: "username", required: true },
  { label: "Email", name: "email", type: "email", required: true },
  { label: "Name", name: "name", required: true },
  { label: "Password", name: "password", required: true, formatter: () => "••••••••",},
];

/**
 * Optional personal information 
 * 
 * TODO: think about privacy settings
 */
export const personalInfoFields: FieldConfig[] = [
  {
    label: "Date of birth",
    name: "dateOfBirth",
    type: "date",
    formatter: formatDateInput,
    placeholder: "YYYY-MM-DD",
  },
  {
    label: "Country",
    name: "country",
    placeholder: "e.g. France",
  },
  {
    label: "City",
    name: "city",
    placeholder: "e.g. Lyon",
  },
];

/**
 * User preference fields
 * 
 * TODO: 
 * (1) implement saving preferences to database and loading them on profile view
 * (2) think about privacy settings
 * 
 */
export const preferencesFields: FieldConfig[] = [
  {
    label: "Dietary preference",
    name: "dietaryPreference",
    placeholder: "e.g. Vegetarian"
  },
  {
    label: "Preferred servings",
    name: "preferredServings",
    placeholder: "e.g. 2"
  },
];
