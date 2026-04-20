import React from "react";
import { InfoTooltip } from "./InfoTooltip";

/**
 * Props for the reusable text-like input component.
 *
 * Besides presentation props, this interface exposes a small set of native
 * browser validation attributes so pages can reuse shared client-side rules.
 */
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
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  title?: string;
  max?: string;
}

/**
 * Renders a labeled input with optional tooltip and native browser validation.
 *
 * The component stays intentionally small: it focuses on rendering a single
 * input and leaves page-specific save logic to parent components.
 */
export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(function FormInput(
  {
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
    minLength,
    maxLength,
    pattern,
    title,
    max,
  },
  ref
) {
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

      {/* Native validation attributes are forwarded so browser checks can be reused. */}
      <input
        ref={ref}
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        title={title}
        max={max}
        className={`${classNameInput} ${
          readOnly ? "cursor-not-allowed bg-slate-50 text-slate-500" : ""
        }`}
      />
    </div>
  );
});

FormInput.displayName = "FormInput";

export default FormInput;
