import React from "react";

// Define the props (properties) for the component
export interface FormInputProps {
  label: string;                 // Text shown above the input (e.g. "Email")
  name: string;                  // Form field name (used by forms & Prisma later)
  type?: string;                 // Input type (text, email, password, tel, etc.)
  placeholder?: string;          // Placeholder text inside the input
  required?: boolean;            // Whether the field is mandatory
  value?: string;                // Current value (useful for controlled inputs)
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void; // Change handler
}

// Create the reusable input component
export const FormInput: React.FC<FormInputProps> = ({
  label,
  name,
  type = "text",                // Default type if none is provided
  placeholder,
  required = false,                // If you don’t pass required = true, it’s optional
  value,
  onChange,
}) => {
  return (
    <div className="space-y-2">
      {/* Label improves accessibility and UX */}
      <label
        htmlFor={name}
        className="text-sm font-medium text-slate-700"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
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
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
      />
    </div>
  );
};

export default FormInput;
