"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileSection } from "@/components/user/ProfileSection";
import { privateDataFields, personalInfoFields, preferencesFields } from "./profile-fields";
import { BackButton } from "@/components/reusable-components/BackButton";
import { MultiFilterGroup } from "@/components/reusable-components/MultiFilterGroup";
import { ActionButton } from "@/components/reusable-components/ActionButton";
import { ErrorMessage } from "@/components/reusable-components/ErrorMessage";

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

const DIETARY_OPTIONS = ["Vegan", "Vegetarian", "Gluten Free", "Dairy Free", "Nut Free"];

type Props = {
  user: ProfileUser;
};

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
  const router = useRouter();
  const [profileUser, setProfileUser] = useState<ProfileUser>(user);
  const [dietarySelections, setDietarySelections] = useState<string[]>(user.dietaries ?? []);
  const [dietarySaving, setDietarySaving] = useState(false);
  const [dietaryError, setDietaryError] = useState<string | null>(null);
  const [dietarySuccess, setDietarySuccess] = useState<string | null>(null);
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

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

  const handleTextFieldSave = async (fieldName: string, value: string) => {
    await handleFieldSave(fieldName, { value });
  };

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
   * brief - handles the removal of the user's avatar image by calling the handleFieldSave function with a null value for the "avatarUrl" field. This will trigger the API to update the user's profile and remove the avatar image from their profile.
   */
  async function handleAvatarRemove() {
    try {
      await handleFieldSave("avatarUrl", { value: null });
    } catch (error) {
      console.error("Failed to remove avatar image", error);
    }
  }

  /**
   * brief - handles the change event when the user selects a new avatar image file. It retrieves the selected file from the input, creates a FormData object to send the file in a POST request to the backend API route for uploading avatar images. If the upload is successful, it logs the URL of the uploaded avatar image. If there is an error during the upload process, it logs an error message to the console.
   * @param - a React change event triggered when the user selects a new avatar image file from the file input. The event contains information about the selected file, which is used to create the FormData object for the API request.
   *
   */
  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; // Get the selected file from the input
    if (!file) {
      console.log("No file selected for avatar change.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file); // Append the file to the form data with the key "file"
    formData.append("kind", "avatar"); // Specify the kind of upload (e.g., "avatar")

    try {
      const response = await fetch("/api/uploads/avatar", {
        method: "POST",
        body: formData, // Send the form data as the request body
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to upload avatar image");
      }

      const data = await response.json(); // this returns the private avatar storage key from the API response
      // save the returned avatar storage key in the database and update the profile state
      await handleFieldSave("avatarUrl", {
        value: data.storageKey,
        sizeBytes: data.sizeBytes,
      });
    } catch (error) {
      alert(error instanceof Error ? error.message : "Upload failed");
    }
  }

  /**
   * Sends a DELETE request to permanently remove the user's account.
   *
   * On success the browser is redirected to the landing page. On failure the
   * error message returned by the API is displayed inline in the form.
   */
  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/users/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });

      if (res.ok) {
        router.push("/");
        return;
      }

      const body = (await res.json()) as { error?: string };
      setDeleteError(body.error ?? "Failed to delete account");
    } catch {
      setDeleteError("Network error");
    } finally {
      setDeleteLoading(false);
    }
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
          <div className="flex h-full flex-col items-center space-y-8 rounded-2xl bg-blue-200 px-4 py-10 shadow-lg sm:px-6 md:px-10">
            <h2 className="text-center font-extrabold text-4xl text-pink-300 sm:text-5xl">
              Avatar
            </h2>

            <div className="w-full max-w-xl space-y-6">
              <div className="flex justify-center">
                <div className="relative">
                  {profileUser.avatarUrl ? (
                    <>
                      <img
                        src={`/api/getAvatar?v=${encodeURIComponent(profileUser.avatarUrl ?? "")}`}
                        alt="User avatar"
                        className="h-44 w-44 rounded-full border border-slate-300 object-cover"
                      />
                      <button
                        type="button"
                        aria-label="Remove avatar"
                        onClick={handleAvatarRemove}
                        className="absolute -right-1 -top-1 flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
                      >
                        x
                      </button>
                    </>
                  ) : (
                    <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100 text-5xl font-semibold text-slate-500">
                      {profileUser?.name?.[0]?.toUpperCase() ?? "U"}
                    </div>
                  )}
                </div>
              </div>

              <label className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 transition hover:bg-slate-50">
                Change avatar
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleAvatarChange}
                />
              </label>
            </div>
          </div>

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
        {/* DELETE ACCOUNT */}
        <div className="mt-2 rounded-2xl border border-red-200 bg-red-50 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-red-700">Delete account</h2>
              <p className="text-sm text-red-500">This action is permanent and cannot be undone.</p>
            </div>
            <ActionButton
              color="red"
              onClick={() => {
                setShowDeleteForm((prev) => !prev);
                setDeletePassword("");
                setDeleteError(null);
              }}
            >
              {showDeleteForm ? "Cancel" : "Delete Account"}
            </ActionButton>
          </div>

          {showDeleteForm && (
            <div className="space-y-4 pt-2">
              <p className="text-sm text-red-600">
                This will permanently delete your account, all your recipes, and all associated
                data. Enter your password to confirm.
              </p>
              <input
                type="password"
                placeholder="Enter your password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-300"
              />
              <ErrorMessage error={deleteError} />
              <div className="flex gap-3">
                <ActionButton
                  color="red"
                  onClick={() => void handleDeleteAccount()}
                  disabled={deleteLoading || !deletePassword}
                >
                  {deleteLoading ? "Deleting…" : "Confirm Delete"}
                </ActionButton>
                <ActionButton
                  color="blue"
                  onClick={() => {
                    setShowDeleteForm(false);
                    setDeletePassword("");
                    setDeleteError(null);
                  }}
                >
                  Cancel
                </ActionButton>
              </div>
            </div>
          )}
        </div>

        <BackButton href="/userDashboard" />
      </div>
    </>
  );
}
