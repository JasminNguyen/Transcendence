"use client";

import { useState } from "react";
import { ProfileSection } from "@/components/user/ProfileSection";
import { privateDataFields, personalInfoFields, preferencesFields } from "./profile-fields";
import { BackButton } from "@/components/reusable-components/BackButton";
import { MultiFilterGroup } from "@/components/reusable-components/MultiFilterGroup";

/**
 * UI-facing user shape used by the profile page.
 *
 * Contains the account, personal, and preference fields rendered in this view,
 * including optional and nullable values as they may be received by the client.
 */
export type ProfileUser = {
  username?: string;
  email?: string;
  name?: string;
  dateOfBirth?: Date | string | null;
  country?: string | null;
  city?: string | null;
  dietaries?: string[];
  preferredServings?: string | number;
};

const DIETARY_OPTIONS = ["Vegan", "Vegetarian", "Gluten_Free", "Dairy_Free", "Nut_Free"];

type Props = {
  user: ProfileUser;
};

/**
 * Renders the user profile page and keeps a local editable copy of user data.
 *
 * The local state is updated after successful field saves so UI changes are
 * reflected immediately without a full page reload.
 */
export default function ProfilePageView({ user }: Props) {
  const [profileUser, setProfileUser] = useState<ProfileUser>(user);
  const [dietarySelections, setDietarySelections] = useState<string[]>(user.dietaries ?? []);
  const [dietarySaving, setDietarySaving] = useState(false);
  const [dietaryError, setDietaryError] = useState<string | null>(null);

  /**
   * Persists a single profile field to the API and updates local state on success.
   *
   * TODO:
   * Add funcionality to upload and update the user's avatar image,
   * which will require changes to the API and database to store the image URL or data.
   *
   * @param fieldName - Profile key to update (for example: "name" or "city").
   * @param value - New value to store for the given field.
   * @throws Error when the API request fails or returns a non-OK status.
   */
  const handleFieldSave = async (fieldName: string, value: string) => {
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        field: fieldName,
        value,
      }),
    });

    if (!response.ok) {
      let errorMessage = "Could not save field";

      try {
        const body = (await response.json()) as { error?: string };
        if (body.error) {
          errorMessage = body.error;
        }
      } catch (parseError) {
        console.error("Failed to parse profile update error response as JSON", parseError);
      }

      throw new Error(errorMessage);
    }

    setProfileUser((previousUser) => ({
      ...previousUser,
      [fieldName]: value,
    }));
  };

  const handleDietarySave = async () => {
    setDietarySaving(true);
    setDietaryError(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field: "dietaries", value: dietarySelections }),
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setDietaryError(body.error ?? "Could not save dietary preferences");
      } else {
        setProfileUser((prev) => ({ ...prev, dietaries: dietarySelections }));
      }
    } catch {
      setDietaryError("Network error");
    } finally {
      setDietarySaving(false);
    }
  };

  return (
    <>
      <div className="space-y-10">
        {/* HEADER */}
        <div className="space-y-4">
          <div className="text-center space-y-6">
            <h1 className="text-4xl font-extrabold text-slate-900 sm:text-5xl">User Profile</h1>
            <p className="mt-2 text-base text-slate-600">
              Manage your personal info, optional details, and preferences.
            </p>
          </div>
        </div>

        {/* AVATAR + ACCOUNT */}
        <div className="mt-2 grid gap-8 md:grid-cols-[380px_1fr]">
          <div className="flex h-full flex-col items-center space-y-8 rounded-2xl bg-blue-200 px-4 py-10 shadow-lg sm:px-6 md:px-10">
            <h2 className="text-center font-extrabold text-4xl text-pink-300 sm:text-5xl">
              Avatar
            </h2>

            <div className="w-full max-w-xl space-y-6">
              <div className="flex justify-center">
                <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100 text-5xl font-semibold text-slate-500">
                  {profileUser?.name?.[0]?.toUpperCase() ?? "U"}
                </div>
              </div>

              <label className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 transition hover:bg-slate-50">
                Change avatar (Coming soon)
                <input type="file" className="hidden" accept="image/*" />
              </label>
            </div>
          </div>

          <div className="w-full">
            <ProfileSection
              title="Account information"
              fields={privateDataFields}
              user={profileUser}
              onFieldSave={handleFieldSave}
              showPasswordChange={true} // Show password change form in this section
            />
          </div>
        </div>

        {/* LOWER SECTIONS */}
        <div className="mt-2 space-y-6">
          <ProfileSection
            title="Personal details"
            fields={personalInfoFields}
            user={profileUser}
            onFieldSave={handleFieldSave}
          />
        </div>
        <div className="mt-2 space-y-6">
          <ProfileSection title="Your Preferences" fields={preferencesFields} user={profileUser}>
            {/* DIETARY RESTRICTIONS */}
            <div className="space-y-3 pt-2">
              <p className="text-sm font-semibold text-slate-700">Dietary restrictions</p>
              <p className="text-xs text-slate-500">Select all that apply to you.</p>
              <MultiFilterGroup
                options={DIETARY_OPTIONS}
                selected={dietarySelections}
                onSelect={setDietarySelections}
              />
              {dietaryError && <p className="text-sm text-red-500">{dietaryError}</p>}
              <button
                onClick={() => void handleDietarySave()}
                disabled={dietarySaving}
                className="rounded-xl bg-blue-100 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-300 disabled:opacity-50"
              >
                {dietarySaving ? "Saving…" : "Save dietary preferences"}
              </button>
            </div>
          </ProfileSection>
        </div>
        <BackButton href="/userDashboard" />
      </div>
    </>
  );
}
