"use client";

import { useEffect, useState } from "react";
import FormInput from "@/components/reusable-components/InputField";
import { Button } from "@/components/reusable-components/Button";

type UserDataFieldProps = {
  label: string;
  labelInfo?: string;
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
  labelInfo,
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setCurrentValue(value ?? "");
    setInitialValue(value ?? "");
  }, [value]);

  const isDirty = currentValue !== initialValue;
  const canShowSaveButton = !readOnly && isDirty && Boolean(onSave);

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    try {
      setErrorMessage(null);
      await onSave?.(currentValue);
      setInitialValue(currentValue);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save changes";
      setErrorMessage(message);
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
            labelInfo={labelInfo}
            name={name}
            type={type}
            placeholder={placeholder}
            required={required}
            value={currentValue}
            onChange={
              readOnly
                ? undefined
                : (event) => {
                    setCurrentValue(event.target.value);
                    setErrorMessage(null);
                  }
            }
            readOnly={readOnly}
          />
        </div>
        {canShowSaveButton && (
          <Button type="button" onClick={handleSave} disabled={isSaving} variant="surface">
            {isSaving ? "Saving..." : "Save"}
          </Button>
        )}
      </div>
      {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}
    </div>
  );
}
