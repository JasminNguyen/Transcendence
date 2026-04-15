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
    <ProfileSection title="Account Security" fields={[]}>
      <h3 className=" text-center font-extrabold text-3xl text-pink-300 sm:text-3xl">
        Change Password
      </h3>
      <PasswordChangeForm
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        setCurrentPassword={setCurrentPassword}
        setNewPassword={setNewPassword}
        setConfirmPassword={setConfirmPassword}
      />
      <h3 className=" text-center font-extrabold text-3xl text-pink-300 sm:text-3xl">
        Advanced Security Options
      </h3>
      <div className="flex justify-center mt-8">
        <TwoFactorAuthToggle twoFactorEnabled={twoFactorEnabled} />
      </div>
    </ProfileSection>
  );
}
