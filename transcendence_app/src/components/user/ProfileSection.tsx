import UserDataField from "@/components/user/UserDataField";
import { useState } from "react";
import React from "react";
import PasswordChangeForm from "@/components/user/PasswordChangeForm";
// Type for field configuration - controls how each field is rendered
export type FieldConfig = {
  label: string;
  labelInfo?: string;
  name: string;
  type?: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  formatter?: (value: unknown) => string; // Custom formatting (e.g., dates)
};

// Props for the reusable ProfileSection component
export type ProfileSectionProps = {
  title: string;
  fields: FieldConfig[];
  user?: Record<string, unknown> | null;
  onFieldSave?: (fieldName: string, value: string) => Promise<void>;
  children?: React.ReactNode;
  showPasswordChange?: boolean; // Optional prop to conditionally show password change form
};

/**
 * Reusable ProfileSection component that renders a section with a title and fields.
 * This data-driven approach reduces duplication and makes it easy to add/modify sections.
 *
 * @param title - The section heading (e.g., "Your private data")
 * @param fields - Array of field configurations defining what to display
 * @param user - The user data object
 * @param onFieldSave - Optional callback when a field is saved
 */
export function ProfileSection({
  title,
  fields,
  user,
  onFieldSave,
  children,
  showPasswordChange,
}: ProfileSectionProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <div className="flex flex-col items-center space-y-8 bg-blue-200 py-10 px-4 sm:px-6 md:px-10 rounded-2xl shadow-lg">
      <h2 className="text-center font-extrabold text-4xl sm:text-5xl md:text-5xl text-pink-300">
        {title}
      </h2>
      <div className="w-full max-w-xl space-y-6">
        {fields.map((field) => {
          const isPasswordChangeField =
            field.name === "currentPassword" ||
            field.name === "newPassword" ||
            field.name === "confirmPassword";

          // Get the raw value from the user object
          const rawValue = user?.[field.name];

          // Apply formatter if provided, otherwise convert to string
          const displayValue = field.formatter ? field.formatter(rawValue) : String(rawValue ?? "");
          return (
            <UserDataField
              key={field.name}
              label={field.label}
              labelInfo={field.labelInfo}
              name={field.name}
              type={field.type}
              required={field.required}
              readOnly={field.readOnly}
              placeholder={field.placeholder}
              value={displayValue}
              onSave={
                !isPasswordChangeField && onFieldSave
                  ? (val) => onFieldSave(field.name, val)
                  : undefined
              }
            />
          );
        })}
        {children}
      </div>
      {showPasswordChange && (
        <PasswordChangeForm
          currentPassword={currentPassword}
          newPassword={newPassword}
          confirmPassword={confirmPassword}
          setCurrentPassword={setCurrentPassword}
          setNewPassword={setNewPassword}
          setConfirmPassword={setConfirmPassword}
        />
      )}
    </div>
  );
}
