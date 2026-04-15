"use client";

/**
 * ProfilePageView.tsx
 *
 * Client-side profile page where the user can view and edit profile data,
 * update preferences, and coordinate the main profile sub-sections.
 */

import { useState } from "react";
import { ProfileSection } from "@/components/user/ProfileSection";
import { privateDataFields, personalInfoFields, preferencesFields } from "./profile-fields";
import { BackButton } from "@/components/reusable-components/BackButton";
import { MultiFilterGroup } from "@/components/reusable-components/MultiFilterGroup";
import ProfileAvatarCard from "./ProfileAvatarCard";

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
  avatarUrl?: string | null;
};

/**
 * Fixed list of dietary options displayed in the preferences section.
 */
const DIETARY_OPTIONS = ["Vegan", "Vegetarian", "Gluten Free", "Dairy Free", "Nut Free"];

/**
 * Props used by the profile page component.
 */
type Props = {
  user: ProfileUser;
};

/**
 * Shape of the payload sent when a profile field is updated.
 */
type ProfileUpdatePayload = {
  value: string | null;
  sizeBytes?: number;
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
  const [dietarySuccess, setDietarySuccess] = useState<string | null>(null);

  /**
   * Persists a single profile field to the API and updates local state on success.
   *
   * TODO:
   * Add funcionality to upload and update the user's avatar image,
   * which will require changes to the API and database to store the image URL or data.
   *
   * @param fieldName - Profile key to update (for example: "name" or "city").
   * @param payload - New value data to store for the given field.
   * @throws Error when the API request fails or returns a non-OK status.
   */
  const handleFieldSave = async (fieldName: string, payload: ProfileUpdatePayload) => {
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        field: fieldName,
        ...payload,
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
      [fieldName]: payload.value,
    }));
  };

  /**
   * Saves a normal text-based profile field by forwarding the value to
   * `handleFieldSave`.
   *
   * @param fieldName - Profile key to update.
   * @param value - New value to store for the given field.
   */
  const handleTextFieldSave = async (fieldName: string, value: string) => {
    await handleFieldSave(fieldName, { value });
  };

  /**
   * Saves the currently selected dietary restrictions and updates the local
   * UI state so the page reflects the saved values immediately.
   */
  const handleDietarySave = async () => {
    setDietarySaving(true);
    setDietaryError(null);
    setDietarySuccess(null);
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
        setDietarySuccess("Dietary preferences updated successfully!");
        setTimeout(() => setDietarySuccess(null), 1000);
      }
    } catch {
      setDietaryError("Network error");
    } finally {
      setDietarySaving(false);
    }
  };

  /**
   * Stores the uploaded avatar reference in the user's profile.
   *
   * @param storageKey The uploaded avatar path returned by the upload endpoint.
   * @param sizeBytes Optional file size metadata returned by the upload endpoint.
   */
  const handleAvatarSave = async (storageKey: string, sizeBytes?: number) => {
    await handleFieldSave("avatarUrl", { value: storageKey, sizeBytes });
  };

  /**
   * Removes the saved avatar reference from the user's profile.
   */
  const handleAvatarRemove = async () => {
    await handleFieldSave("avatarUrl", { value: null });
  };

  return (
    <>
      <div className="space-y-10 ">
        {/* HEADER */}
        <div className="relative flex items-center justify-center">
          <div className="absolute left-0">
            <BackButton href="/userDashboard" />
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-extrabold text-slate-900 sm:text-5xl">User Profile</h1>
            <p className="mt-2 text-base text-slate-600">
              Manage your personal info, optional details, and preferences.
            </p>
          </div>
        </div>

        {/* AVATAR + ACCOUNT */}
        <div className="mt-2 grid gap-8 md:grid-cols-[380px_1fr]">
          <ProfileAvatarCard
            avatarUrl={profileUser.avatarUrl}
            displayName={profileUser.name}
            onAvatarSave={handleAvatarSave}
            onAvatarRemove={handleAvatarRemove}
          />

          <div className="w-full">
            <ProfileSection
              title="Account information"
              fields={privateDataFields}
              user={profileUser}
              onFieldSave={handleTextFieldSave}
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
            onFieldSave={handleTextFieldSave}
          />
        </div>
        <div className="mt-2 space-y-6">
          <ProfileSection title="Your Preferences" fields={preferencesFields} user={profileUser}>
            {/* DIETARY RESTRICTIONS */}
            <div className="space-y-3 pt-2">
              <p className=" font-semibold text-slate-700">Dietary restrictions</p>
              <p className="text-sm text-slate-500">Select all that apply to you.</p>
              <MultiFilterGroup
                options={DIETARY_OPTIONS}
                selected={dietarySelections}
                onSelect={setDietarySelections}
              />
              {dietaryError && <p className="text-sm text-red-500">{dietaryError}</p>}
              <button
                onClick={() => void handleDietarySave()}
                disabled={dietarySaving}
                className="mx-auto mt-10 flex w-[max-content] min-w-[280px] justify-center rounded-xl bg-pink-100 px-4 py-2.5 text-xl font-semibold text-pink-600 transition hover:bg-pink-300 disabled:opacity-50"
              >
                {dietarySuccess ? "Saved!" : "Save dietary preferences"}
              </button>
            </div>
          </ProfileSection>
        </div>
        <BackButton href="/userDashboard" />
      </div>
    </>
  );
}
