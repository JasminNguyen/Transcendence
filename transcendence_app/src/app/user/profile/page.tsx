import { ProfileSection, FieldConfig } from "@/components/user/ProfileSection";
import { getUserById } from "@/server/user/route";

// ============================================================================
// Field Configurations - Page-specific data defining what fields to show
// ============================================================================

// Utility function to format dates in a readable way
const formatDate = (value?: Date | string | null): string => {
  if (!value) return "";
  
  const date = value instanceof Date ? value : new Date(value);
  
  if (Number.isNaN(date.getTime())) return "";
  
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

// Required private data fields from registration
const privateDataFields: FieldConfig[] = [
  { label: "Username", name: "username", required: true },
  { label: "Email", name: "email", type: "email", required: true },
  { label: "Name", name: "name", required: true },
];

// Optional/read-only account information
const additionalInfoFields: FieldConfig[] = [
  { 
    label: "Account created", 
    name: "createdAt", 
    readOnly: true,
    formatter: formatDate 
  },
  { 
    label: "Last updated", 
    name: "updatedAt", 
    readOnly: true,
    formatter: formatDate 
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
      <ProfileSection
        title="Your private data"
        fields={privateDataFields}
        user={user}
      />
      
      <ProfileSection
        title="Additional information (optional)"
        fields={additionalInfoFields}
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