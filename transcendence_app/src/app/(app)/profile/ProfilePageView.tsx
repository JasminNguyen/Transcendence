"use client";

/**
 * ProfilePageView.tsx
 *
 * Client-side profile page where the user can view and edit profile data,
 * update preferences, and manage the avatar preview/upload flow.
 */

import { useEffect, useState } from "react";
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
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarUploadProgress, setAvatarUploadProgress] = useState<number | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  /**
   * brief - cleans up the object URL created for the avatar preview when the
   * component unmounts or when a new avatar file is selected. This prevents
   * memory leaks by revoking the previously created object URL whenever it is
   * no longer needed.
   * The useEffect hook is used to perform this cleanup action, and it depends
   * on the avatarPreviewUrl state variable. Whenever avatarPreviewUrl changes
   * (for example, when a new avatar file is selected), the effect will run and
   * revoke the previous object URL if it exists. Additionally, when the
   * component unmounts, the cleanup function will also be called to ensure
   * that any remaining object URL is revoked.
   */
  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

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
   * brief - handles the removal of the user's avatar image by calling the
   * handleFieldSave function with a null value for the "avatarUrl" field. This
   * will trigger the API to update the user's profile and remove the avatar
   * image from their profile.
   */
  async function handleAvatarRemove() {
    try {
      setAvatarError(null);
      await handleFieldSave("avatarUrl", { value: null });
      clearPendingAvatar();
    } catch (error) {
      console.error("Failed to remove avatar image", error);
      setAvatarError(error instanceof Error ? error.message : "Failed to remove avatar");
    }
  }

  /**
   * brief - clears the pending avatar file and revokes the object URL created
   * for the avatar preview. This function is called when the user cancels the
   * avatar change or after a successful avatar upload to clean up any
   * temporary state related to the avatar preview.
   * It sets the pendingAvatarFile state to null and updates the
   * avatarPreviewUrl state to null after revoking the previous object URL if
   * it exists. This ensures that any resources associated with the avatar
   * preview are properly released and prevents memory leaks.
   */
  function clearPendingAvatar() {
    setPendingAvatarFile(null);
    setAvatarPreviewUrl((previousPreviewUrl) => {
      if (previousPreviewUrl) {
        URL.revokeObjectURL(previousPreviewUrl);
      }
      return null;
    });
  }

  /**
   * brief - uploads the selected avatar image file to the backend API with
   * progress tracking. It creates a FormData object, appends the file and its
   * metadata, and sends a POST request to the "/api/uploads/avatar" endpoint.
   * The function returns a promise that resolves with the storage key and size
   * of the uploaded avatar image on success, or rejects with an error message
   * if the upload fails.
   * @param file
   * @returns - a promise that resolves with an object containing the storage
   * key and size of the uploaded avatar image on success, or rejects with an
   * error message if the upload fails. The storage key can be used to
   * reference the uploaded avatar image in the user's profile.
   */
  function uploadAvatarWithProgress(file: File) {
    return new Promise<{ storageKey: string; sizeBytes?: number }>((resolve, reject) => {
      const formData = new FormData(); // Create a FormData object to send the file in the POST request
      formData.append("file", file);
      formData.append("kind", "avatar");

      const xhr = new XMLHttpRequest(); // Create a new XMLHttpRequest to handle the file upload with progress tracking
      xhr.open("POST", "/api/uploads/avatar"); //  POST request to the backend API route for uploading avatar images

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable) {
          return;
        }

        const percent = Math.round((event.loaded / event.total) * 100);
        setAvatarUploadProgress(percent);
      };

      xhr.onload = () => {
        let data: { error?: string; storageKey?: string; sizeBytes?: number } | null = null;

        try {
          data = JSON.parse(xhr.responseText) as {
            error?: string;
            storageKey?: string;
            sizeBytes?: number;
          };
        } catch {
          reject(new Error("Invalid upload response"));
          return;
        }

        if (xhr.status < 200 || xhr.status >= 300 || !data.storageKey) {
          reject(new Error(data.error ?? "Failed to upload avatar image"));
          return;
        }

        resolve({
          storageKey: data.storageKey,
          sizeBytes: data.sizeBytes,
        });
      };

      xhr.onerror = () => {
        reject(new Error("Network error during avatar upload"));
      };

      xhr.onabort = () => {
        reject(new Error("Avatar upload was cancelled"));
      };

      xhr.send(formData);
    });
  }

  /**
   * brief - handles the change event when the user selects a new avatar image
   * file. It retrieves the selected file from the input, creates a FormData
   * object to send the file in a POST request to the backend API route for
   * uploading avatar images. If the upload is successful, it logs the URL of
   * the uploaded avatar image. If there is an error during the upload process,
   * it logs an error message to the console.
   * @param - a React change event triggered when the user selects a new avatar
   * image file from the file input. The event contains information about the
   * selected file, which is used to create the FormData object for the API
   * request.
   */
  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (avatarUploading) {
      // if already uploading
      e.target.value = ""; // Clear the file input value to allow re-selection of the same file later
      return;
    }

    const file = e.target.files?.[0]; // Get the selected file from the input
    if (!file) {
      console.log("No file selected for avatar change.");
      return;
    }
    setAvatarError(null); // Clear any previous error messages
    setPendingAvatarFile(file); // Update state with the selected avatar file
    setAvatarPreviewUrl((previousPreviewUrl) => {
      // Create a preview URL for the selected avatar file
      if (previousPreviewUrl) {
        URL.revokeObjectURL(previousPreviewUrl);
      }
      return URL.createObjectURL(file);
    });
    e.target.value = "";
  }

  /**
   * brief - handles the confirmation of the avatar upload by sending the
   * selected avatar file to the backend API for processing. It creates a
   * FormData object, appends the selected file and its metadata, and makes a
   * POST request to the "/api/uploads/avatar" endpoint. If the upload is
   * successful, it calls the handleFieldSave function to update the user's
   * profile with the new avatar URL and clears the pending avatar state. If
   * there is an error during the upload process, it sets an error message in
   * the component's state to inform the user.
   * This function is typically called when the user confirms their avatar
   * selection and wants to save the new avatar image to their profile.
   */
  async function handleAvatarUploadConfirm() {
    if (!pendingAvatarFile) {
      return;
    }

    try {
      setAvatarError(null);
      setAvatarUploading(true);
      setAvatarUploadProgress(0);

      const data = await uploadAvatarWithProgress(pendingAvatarFile); // Upload the avatar file and get the storage key and size from the response

      await handleFieldSave("avatarUrl", {
        value: data.storageKey,
        sizeBytes: data.sizeBytes,
      });

      clearPendingAvatar();
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setAvatarUploading(false); // Reset uploading state regardless of success or failure
      setAvatarUploadProgress(null); // clear upload progress after completion
    }
  }

  /**
   * deciding which avatar URL to display: the preview URL for a newly selected
   * avatar file, or the existing avatar URL from the user's profile (if it
   * exists). If neither is available, it will be null and a placeholder will
   * be shown instead.
   * If there is a pending avatar file with a preview URL, use that for display
   * If there is no pending avatar but the user has an existing avatar URL,
   * construct the URL to fetch the avatar image from the server
   */
  const displayedAvatarSrc = avatarPreviewUrl
    ? avatarPreviewUrl
    : profileUser.avatarUrl
      ? `/api/getAvatar?v=${encodeURIComponent(profileUser.avatarUrl)}`
      : null;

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
                  {displayedAvatarSrc ? (
                    <>
                      <img
                        src={displayedAvatarSrc}
                        alt="User avatar"
                        className="h-44 w-44 rounded-full border border-slate-300 object-cover"
                      />
                      {!pendingAvatarFile ? (
                        <button
                          type="button"
                          aria-label="Remove avatar"
                          onClick={handleAvatarRemove}
                          className="absolute -right-1 -top-1 flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
                        >
                          x
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100 text-5xl font-semibold text-slate-500">
                      {profileUser?.name?.[0]?.toUpperCase() ?? "U"}
                    </div>
                  )}
                </div>
              </div>

              <label
                className={`inline-flex w-full items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-base font-medium text-slate-900 transition ${
                  avatarUploading
                    ? "cursor-not-allowed bg-slate-100 text-slate-500"
                    : "cursor-pointer bg-white hover:bg-slate-50"
                }`}
              >
                Change avatar
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={avatarUploading}
                />
              </label>
              {pendingAvatarFile ? (
                <div className="space-y-3">
                  <p className="text-center text-sm text-slate-600">
                    Previewing `{pendingAvatarFile.name}`. Save it to update your avatar.
                  </p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => void handleAvatarUploadConfirm()}
                      disabled={avatarUploading}
                      className="flex-1 rounded-xl bg-pink-100 px-4 py-2.5 text-base font-medium text-pink-700 transition hover:bg-pink-200 disabled:opacity-50"
                    >
                      {avatarUploading ? "Saving..." : "Save avatar"}
                    </button>
                    <button
                      type="button"
                      onClick={clearPendingAvatar}
                      disabled={avatarUploading}
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                  {avatarUploading && avatarUploadProgress !== null ? (
                    <div className="space-y-2">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-pink-400 transition-[width]"
                          style={{ width: `${avatarUploadProgress}%` }}
                        />
                      </div>
                      <p className="text-center text-sm text-slate-600">
                        Uploading avatar... {avatarUploadProgress}%
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {avatarError ? (
                <p className="text-center text-sm text-red-500">{avatarError}</p>
              ) : null}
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
        <BackButton href="/userDashboard" />
      </div>
    </>
  );
}
