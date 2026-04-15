"use client";

/**
 * ProfilePageView.tsx
 *
 * Client-side profile page where the user can view and edit profile data,
 * update preferences, and coordinate the main profile sub-sections.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileSection } from "@/components/user/ProfileSection";
import { privateDataFields, personalInfoFields } from "./profile-fields";
import { BackButton } from "@/components/reusable-components/BackButton";
import { ActionButton } from "@/components/reusable-components/ActionButton";
import { ErrorMessage } from "@/components/reusable-components/ErrorMessage";
import ProfileAvatarCard from "./ProfileAvatarCard";
import DietaryPreferencesSection from "./DietaryPreferencesSection";
import AccountManagementSection from "./AccountManagementSection";
import { logger } from "@/lib/logger";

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
  twoFactorEnabled?: boolean;
};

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
  const router = useRouter();
  const [profileUser, setProfileUser] = useState<ProfileUser>(user);
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  /**
   * Persists a single profile field to the API and updates local state on success.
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
        logger.error("Failed to parse profile update error response as JSON", parseError);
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
            <BackButton href="/user-dashboard" />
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
              title="Account Information"
              fields={privateDataFields}
              user={profileUser}
              onFieldSave={handleTextFieldSave}
            />
          </div>
        </div>

        {/* LOWER SECTIONS */}
        <div className="mt-2 space-y-6">
          <ProfileSection
            title="Personal Details"
            fields={personalInfoFields}
            user={profileUser}
            onFieldSave={handleTextFieldSave}
          />
        </div>
        <DietaryPreferencesSection
          user={profileUser}
          onDietariesSaved={(dietaries) => {
            setProfileUser((prev) => ({ ...prev, dietaries }));
          }}
        />
        <AccountManagementSection twoFactorEnabled={profileUser.twoFactorEnabled ?? false} />

        <div className="flex flex-col items-center space-y-8 bg-red-200 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
          {/* <div className="mt-2 rounded-2xl border border-red-200 bg-red-50 p-6 space-y-4"> */}
          {/* <div className="flex items-center justify-between"> */}
          {/* <div> */}
          <div className="w-full max-w-xl space-y-6">
            <h2 className="text-center font-extrabold text-4xl sm:text-5xl md:text-5xl text-pink-300">
              Delete Account
            </h2>
            {/* <h2 className="text-lg font-semibold text-red-700">Delete account</h2> */}
            <p className="text-center font-bold text-red-500">
              This action is permanent and cannot be undone.
            </p>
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
          {/* </div> */}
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
        <BackButton href="/user-dashboard" />
      </div>
    </>
  );
}
