"use client";

import { useEffect, useRef, useState } from "react";
import FormInput from "@/components/reusable-components/InputField";
import { Button } from "@/components/reusable-components/Button";
import type { UserFieldClientRule } from "@/lib/userFieldClientRules";

type UserDataFieldProps = UserFieldClientRule & {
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
 * Renders an editable profile field with local draft state and save handling.
 *
 * The field uses browser-native validation before calling `onSave`, which keeps
 * the client-side checks lightweight while the server remains the final authority.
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
  minLength,
  maxLength,
  pattern,
  title,
  max,
}: UserDataFieldProps) {
  const [currentValue, setCurrentValue] = useState(value ?? "");
  const [initialValue, setInitialValue] = useState(value ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

    // Profile fields save through a button click instead of form submit,
    // so we trigger native browser validation manually before sending.
    if (inputRef.current && !inputRef.current.reportValidity()) {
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
            ref={inputRef}
            label={label}
            labelInfo={labelInfo}
            name={name}
            type={type}
            placeholder={placeholder}
            required={required}
            minLength={minLength}
            maxLength={maxLength}
            pattern={pattern}
            title={title}
            max={max}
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
