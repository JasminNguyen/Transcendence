"use client";
import { useState } from "react";
import { CustomDropdown } from "./CustomDropdown";

type FieldOption = string | { value: string; label: string };

interface OrderSelectorProps {
  fields: FieldOption[];
  value?: { field: string; direction: "asc" | "desc" };
  onChange: (order: { field: string; direction: "asc" | "desc" }) => void;
}

export const OrderSelector: React.FC<OrderSelectorProps> = ({ fields, value, onChange }) => {
  const [field, setField] = useState(value?.field || "id");
  const [direction, setDirection] = useState<"asc" | "desc">(value?.direction || "asc");

  const handleFieldChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newField = e.target.value;
    setField(newField);
    onChange({ field: newField, direction });
  };

  const handleDirectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDirection = e.target.value as "asc" | "desc";
    setDirection(newDirection);
    onChange({ field, direction: newDirection });
  };

  return (
    <div className="flex items-center justify-center gap-2">
      <CustomDropdown
        label="Sort by"
        options={fields}
        value={field}
        onChange={(val) => {
          setField(val);
          onChange({ field: val, direction });
        }}
      />

      <CustomDropdown
        label="Direction"
        options={[
          { value: "asc", label: "Ascending" },
          { value: "desc", label: "Descending" },
        ]}
        value={direction}
        onChange={(val) => {
          setDirection(val as "asc" | "desc");
          onChange({ field, direction: val as "asc" | "desc" });
        }}
      />
    </div>
  );
};
