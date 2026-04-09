import React from "react";
import { InfoTooltip } from "./InfoTooltip";

// Define the props (properties) for the component
export interface FormInputProps {
  label: string; // Text shown above the input (e.g. "Email")
  name: string; // Form field name (used by forms & Prisma later)
  type?: string; // Input type (text, email, password, tel, etc.)
  placeholder?: string; // Placeholder text inside the input
  required?: boolean; // Whether the field is mandatory
  value?: string; // Current value (useful for controlled inputs)
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void; // Change handler
  readOnly?: boolean; // Prevent editing while keeping styling
  labelInfo?: string;
  labelInfoAriaLabel?: string;
  className?: string;
  classNameInput?: string;
}

/**
 * Function to create a reusable input component for forms. It accepts various props to customize its behavior and appearance.
 * Some props have default values (like type and required) to make it easier to use for common cases.
 * readOnly prop allows the input to be displayed without allowing user edits, which is useful for showing non-editable information in a consistent style.
 */
export const FormInput: React.FC<FormInputProps> = ({
  label,
  name,
  type = "text",
  placeholder,
  required = false,
  value,
  onChange,
  readOnly = false,
  labelInfo,
  labelInfoAriaLabel,
  className = "text-base font-medium text-slate-700",
  classNameInput = "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200",
}) => {
  return (
    <div className="space-y-2">
      {/* Label improves accessibility and UX */}
      <label htmlFor={name} className={className}>
        <span className="inline-flex items-center gap-1.5">
          <span>
            {label}
            {required && <span className="text-red-500"> *</span>}
          </span>
          {labelInfo && (
            <InfoTooltip
              text={labelInfo}
              ariaLabel={labelInfoAriaLabel || `More information about ${label || name}`}
            />
          )}
        </span>
      </label>

      {/* Input field */}
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        className={`${classNameInput} ${
          readOnly ? "cursor-not-allowed bg-slate-50 text-slate-500" : ""
        }`}
      />
    </div>
  );
};

export default FormInput;
