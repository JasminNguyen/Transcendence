"use client";

import { useState } from "react";
import { ProfileSection } from "@/components/user/ProfileSection";
import TwoFactorAuthToggle from "./TwoFactorAuthToggle";
import PasswordChangeForm from "@/components/user/PasswordChangeForm";

type Props = {
  twoFactorEnabled: boolean;
};

export default function AccountManagementSection({ twoFactorEnabled }: Props) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <ProfileSection title="Account Management" fields={[]}>
      <h2 className=" text-center font-extrabold text-3xl text-pink-300 sm:text-3xl">
        Change Password
      </h2>
      <PasswordChangeForm
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        setCurrentPassword={setCurrentPassword}
        setNewPassword={setNewPassword}
        setConfirmPassword={setConfirmPassword}
      />
      <h2 className=" text-center font-extrabold text-3xl text-pink-300 sm:text-3xl">
        Connections
      </h2>
      <div className="flex flex-col items-stretch gap-4 mt-8 sm:flex-row sm:items-center sm:justify-between">
        <TwoFactorAuthToggle twoFactorEnabled={twoFactorEnabled} />
        <button
          type="button"
          disabled
          className="mx-auto flex w-full max-w-xs cursor-not-allowed justify-center rounded-xl bg-pink-100 px-4 py-2.5 text-xl font-semibold text-pink-600 opacity-50"
        >
          Delete Account
        </button>

      </div>
    </ProfileSection>
  );
}
