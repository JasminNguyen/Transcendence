"use client";

/**
 * ProfileAvatarCard.tsx
 *
 * Client-side component for previewing, uploading, and removing the user's
 * avatar image on the profile page.
 */

import { useEffect, useRef, useState, type ChangeEvent } from "react";

/**
 * Props accepted by the `ProfileAvatarCard` component.
 */
type ProfileAvatarCardProps = {
  avatarUrl?: string | null;
  displayName?: string;
  onAvatarSave: (storageKey: string, sizeBytes?: number) => Promise<void>;
  onAvatarRemove: () => Promise<void>;
};

/**
 * Response shape returned after a successful avatar upload.
 */
type UploadAvatarResult = {
  storageKey: string;
  sizeBytes?: number;
};

/**
 * Renders the avatar card and manages the avatar preview/upload workflow.
 *
 * The component owns temporary upload state, while the parent component stays
 * responsible for persisting the final avatar reference in the profile data.
 */
export default function ProfileAvatarCard({
  avatarUrl,
  displayName,
  onAvatarSave,
  onAvatarRemove,
}: ProfileAvatarCardProps) {
  const activeUploadXhrRef = useRef<XMLHttpRequest | null>(null);
  const isMountedRef = useRef(true);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarUploadProgress, setAvatarUploadProgress] = useState<number | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  /**
   * When leaving the page, stop the current upload and mark the component as unmounted.
   * This prevents XHR callbacks from trying to update state after navigation.
   */
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      activeUploadXhrRef.current?.abort();
    };
  }, []);

  /**
   * Cleans up the temporary object URL used for avatar previews.
   */
  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  /**
   * Clears the temporary file and preview URL after cancel, save, or remove.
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
   * Uploads the selected avatar file and reports progress to the UI.
   *
   * @param file The selected avatar image file.
   * @returns The storage reference returned by the upload endpoint.
   */
  function uploadAvatarWithProgress(file: File) {
    return new Promise<UploadAvatarResult>((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "avatar");

      const xhr = new XMLHttpRequest();
      activeUploadXhrRef.current = xhr;
      xhr.open("POST", "/api/uploads/avatar");

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || !isMountedRef.current) {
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

      // Clear the ref when this request finishes so we do not keep stale XHR objects.
      xhr.onloadend = () => {
        if (activeUploadXhrRef.current === xhr) {
          activeUploadXhrRef.current = null;
        }
      };

      xhr.send(formData);
    });
  }

  /**
   * Stores the selected file and creates a local preview URL for it.
   *
   * @param event The file input change event from the browser.
   */
  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    if (avatarUploading) {
      event.target.value = "";
      return;
    }

    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setAvatarError(null);
    setPendingAvatarFile(file);
    setAvatarPreviewUrl((previousPreviewUrl) => {
      if (previousPreviewUrl) {
        URL.revokeObjectURL(previousPreviewUrl);
      }
      return URL.createObjectURL(file);
    });
    event.target.value = "";
  }

  /**
   * Uploads the selected avatar file and persists the returned storage key.
   */
  async function handleAvatarUploadConfirm() {
    if (!pendingAvatarFile) {
      return;
    }

    try {
      // Extra guard: do not start UI state updates if unmount already happened.
      if (!isMountedRef.current) {
        return;
      }

      setAvatarError(null);
      setAvatarUploading(true);
      setAvatarUploadProgress(0);

      const data = await uploadAvatarWithProgress(pendingAvatarFile);
      await onAvatarSave(data.storageKey, data.sizeBytes);

      // The component may unmount while awaiting upload/save, so check before setState.
      if (isMountedRef.current) {
        clearPendingAvatar();
      }
    } catch (error) {
      if (isMountedRef.current) {
        setAvatarError(error instanceof Error ? error.message : "Upload failed");
      }
    } finally {
      if (isMountedRef.current) {
        setAvatarUploading(false);
        setAvatarUploadProgress(null);
      }
    }
  }

  /**
   * Removes the avatar from the saved profile and clears any temporary preview.
   */
  async function handleAvatarRemove() {
    try {
      setAvatarError(null);
      await onAvatarRemove();
      clearPendingAvatar();
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : "Failed to remove avatar");
    }
  }

  /**
   * Chooses between the temporary preview image and the saved avatar image.
   */
  const displayedAvatarSrc = avatarPreviewUrl
    ? avatarPreviewUrl
    : avatarUrl
      ? `/api/getAvatar?v=${encodeURIComponent(avatarUrl)}`
      : null;

  const placeholderInitial = displayName?.[0]?.toUpperCase() ?? "U";

  return (
    <div className="flex h-full flex-col items-center space-y-8 rounded-2xl bg-blue-200 px-4 py-10 shadow-lg sm:px-6 md:px-10">
      <h2 className="text-center font-extrabold text-4xl text-pink-300 sm:text-5xl">Avatar</h2>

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
                    onClick={() => void handleAvatarRemove()}
                    className="absolute -right-1 -top-1 flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
                  >
                    x
                  </button>
                ) : null}
              </>
            ) : (
              <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100 text-5xl font-semibold text-slate-500">
                {placeholderInitial}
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

        {avatarError ? <p className="text-center text-sm text-red-500">{avatarError}</p> : null}
      </div>
    </div>
  );
}
