import React, { useState } from "react";

const MIN_PASSWORD_LENGTH = 6;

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

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }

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
        // Keep the fallback message when the response body is not valid JSON.
      }

      alert("Error changing password: " + errorMessage);
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 1000);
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
