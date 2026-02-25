"use client";

import { useEffect, useState } from "react";
import FormInput from "@/components/reusable-components/InputField";

type UserDataFieldProps = {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  value?: string | null;
  readOnly?: boolean;
  onSave?: (value: string) => void | Promise<void>;
};

/**
 * Function to create a user data field component that can be used to display and edit user information. It accepts various props to customize its behavior and appearance, including an onSave callback for handling save actions.
 * The component manages its own state for the current value and tracks whether it has been modified (isDirty) to conditionally show a save button. It also handles asynchronous save operations with a loading state (isSaving) to prevent multiple saves at once.
 * readOnly prop allows the field to be displayed without allowing user edits, which is useful for showing non-editable information in a consistent style.
 * The component uses the FormInput component for the input field, and it conditionally renders a save button when the value has been modified and is not read-only. When the save button is clicked, it calls the onSave callback and updates the initial value upon successful save.
 * 
 * NOTE: Save button can be extracted into a separate component if needed for better separation of concerns and reusability, but it is kept within the UserDataField component for simplicity in this implementation.
 */
export default function UserDataField({
  label,
  name,
  type = "text",
  placeholder,
  required = false,
  value,
  readOnly = false,
  onSave,
}: UserDataFieldProps) {
  const [currentValue, setCurrentValue] = useState(value ?? "");
  const [initialValue, setInitialValue] = useState(value ?? "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setCurrentValue(value ?? "");
    setInitialValue(value ?? "");
  }, [value]);

  const isDirty = currentValue !== initialValue;
  const showSaveButton = !readOnly && isDirty;

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    try {
      await onSave?.(currentValue);
      setInitialValue(currentValue);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <FormInput
            label={label}
            name={name}
            type={type}
            placeholder={placeholder}
            required={required}
            value={currentValue}
            onChange={
              readOnly ? undefined : (event) => setCurrentValue(event.target.value)
            }
            readOnly={readOnly}
          />
        </div>
        {showSaveButton && (
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        )}
      </div>
    </div>
  );
}
