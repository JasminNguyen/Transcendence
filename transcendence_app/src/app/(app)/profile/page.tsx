import { ProfileSection, FieldConfig } from "@/components/user/ProfileSection";
import { getUserById } from "@/server/user/route";

// ============================================================================
// Field Configurations - Page-specific data defining what fields to show
// ============================================================================

/**
 * Normalize Date values into YYYY-MM-DD strings for date inputs.
 */
const formatDateInput = (value?: Date | string | null): string => {
  if (!value) return "";

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
};


// Required private data fields from registration
const privateDataFields: FieldConfig[] = [
  { label: "Username", name: "username", required: true },
  { label: "Email", name: "email", type: "email", required: true },
  { label: "Name", name: "name", required: true },
];

// Optional personal information and privacy settings
const personalInfoFields: FieldConfig[] = [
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

// User preference fields (future: save to database)
const preferencesFields: FieldConfig[] = [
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

// ============================================================================
// Page Component
// ============================================================================

/**
 * Render the user profile layout with avatar panel and profile sections.
 */
export default async function UserProfile() {
  const user = await getUserById("1"); // Example user ID

  // Optional: Add save handler for field updates
  // const handleFieldSave = async (fieldName: string, value: string) => {
  //   'use server';
  //   // TODO: Call API to update user field
  // };

  return (
    <>
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 sm:text-5xl">
          User Profile
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Manage your personal info, optional details, and preferences.
        </p>
      </div>

      <div className="mt-10 grid items-start gap-8 md:grid-cols-[280px,1fr]">
        <div className="flex flex-col items-center space-y-6 rounded-2xl bg-blue-200 px-6 py-8 shadow-lg">
          <h2 className="text-center text-3xl font-extrabold text-pink-300 sm:text-4xl">
            Avatar
          </h2>
          <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-4xl font-semibold text-slate-500">
            {user?.name?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-slate-700">Profile photo</p>
            <label className="mt-3 inline-flex cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
              Change avatar
              <input type="file" className="hidden" accept="image/*" />
            </label>
          </div>
        </div>
        <div className="w-full">
          <ProfileSection
            title="Account information"
            fields={privateDataFields}
            user={user}
          />
        </div>
      </div>

      <ProfileSection
        title="Personal details"
        fields={personalInfoFields}
        user={user}
      />

      <ProfileSection
        title="Your Preferences"
        fields={preferencesFields}
        user={user}
      />
    </>
  );
}