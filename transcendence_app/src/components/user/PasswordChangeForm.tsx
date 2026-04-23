/**
 * Password update form used in the profile/security area.
 *
 * It performs lightweight browser-side checks before calling the password
 * change API and provides clear feedback for common input mistakes.
 */
import React, { useState } from "react";

const MIN_PASSWORD_LENGTH = 6;

/**
 * Renders three password inputs and submits a password change request.
 *
 * @param currentPassword User's current password value.
 * @param newPassword Proposed new password value.
 * @param confirmPassword Confirmation value for the new password.
 * @param setCurrentPassword State setter for current password.
 * @param setNewPassword State setter for new password.
 * @param setConfirmPassword State setter for confirm password.
 * @returns Password change form UI.
 */
export default function PasswordChangeForm({
  currentPassword,
  newPassword,
  confirmPassword,
  setCurrentPassword,
  setNewPassword,
  setConfirmPassword,
}: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  setCurrentPassword: (value: string) => void;
  setNewPassword: (value: string) => void;
  setConfirmPassword: (value: string) => void;
}) {
  const [success, setSuccess] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const currentPasswordMissing =
    currentPassword.length === 0 && (newPassword.length > 0 || confirmPassword.length > 0);
  const newPasswordTooShort = newPassword.length > 0 && newPassword.length < MIN_PASSWORD_LENGTH;
  const passwordMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length >= MIN_PASSWORD_LENGTH &&
    confirmPassword.length > 0 &&
    newPassword === confirmPassword;

  const validationMessage = currentPasswordMissing
    ? "Current password is required."
    : newPasswordTooShort
      ? `New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
      : passwordMismatch
        ? "New password and confirm password do not match."
        : null;

  /**
   * Handles form submission by validating inputs and calling the API.
   *
   * @param e React form submit event.
   */
  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }

    setRequestError(null);

    try {
      const res = await fetch("/api/passwordChange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      if (!res.ok) {
        let errorMessage = "Unable to change password. Please try again.";

        try {
          const data = await res.json();
          if (data && typeof data.error === "string" && data.error.trim().length > 0) {
            errorMessage = data.error;
          }
        } catch {
          errorMessage = "Unable to change password. Please try again.";
        }

        setRequestError(errorMessage);
        return;
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 1000);
    } catch {
      setRequestError("Network error. Please check your connection and try again.");
    }
  }
  return (
    <form onSubmit={handleChangePassword} className="w-full max-w-xl space-y-3">
      <input
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        placeholder="Current password"
        aria-invalid={currentPasswordMissing}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
        required
      />
      <input
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="New password"
        minLength={MIN_PASSWORD_LENGTH}
        aria-invalid={newPasswordTooShort || passwordMismatch}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
        required
      />
      <input
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="Confirm new password"
        minLength={MIN_PASSWORD_LENGTH}
        aria-invalid={passwordMismatch}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
        required
      />
      {validationMessage && (
        <p className="text-sm text-red-600" role="alert">
          {validationMessage}
        </p>
      )}
      {requestError && (
        <p className="text-sm text-red-600" role="alert">
          {requestError}
        </p>
      )}
      <div className="flex justify-center">
        <button
          className="mx-auto flex w-full max-w-xs justify-center rounded-xl bg-pink-100 px-4 py-2.5 text-xl font-semibold text-pink-600 transition hover:bg-pink-300 disabled:opacity-50"
          type="submit"
          disabled={!canSubmit}
        >
          {success ? "Saved!" : "Change Password"}
        </button>
      </div>
    </form>
  );
}
