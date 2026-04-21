"use client";

import type { UserFieldClientRule } from "@/lib/userFieldClientRules";

/**
 * Props for the small auth form input component.
 *
 * The native validation attributes allow signup/login forms to use shared
 * browser-side rules while the backend still performs final validation.
 */
export type FieldProps = UserFieldClientRule & {
  label: string;
  id: string;
  type?: string;
  placeholder?: string;
};

/**
 * Renders a simple labeled input used by auth forms.
 *
 * This component intentionally stays smaller than `FormInput`; it only handles
 * the plain form-field use case where the browser validates on submit.
 */
export function Field({
  label,
  id,
  type = "text",
  placeholder,
  required = false,
  minLength,
  maxLength,
  pattern,
  title,
  max,
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        title={title}
        max={max}
        className="w-full rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-slate-200"
      />
    </div>
  );
}
