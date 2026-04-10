import { useState, useRef, useEffect } from "react";
import type React from "react";

type DropdownOption = string | { value: string; label: string };

interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (val: string) => void;
  label?: string;
  width?: number;
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  options,
  value,
  onChange,
  label,
  width,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalized = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const selectedLabel = normalized.find((o) => o.value === value)?.label ?? value;
  const longestOptionLength = Math.max(
    ...normalized.map((o) => o.label.length),
    selectedLabel.length
  );
  const calculatedWidth = width ?? Math.max(100, longestOptionLength * 8); // rough px estimate

  return (
    <div ref={containerRef} className={`relative inline-block ${open ? "z-50" : ""}`}>
      {label && <div className="text-blue-800 text-sm font-medium mb-1">{label}</div>}
      <div
        className="px-3 py-2 border border-blue-300 rounded cursor-pointer bg-white text-blue-800"
        style={{ width: calculatedWidth }}
        onClick={() => setOpen(!open)}
      >
        {selectedLabel}
      </div>
      {open && (
        <div className="absolute mt-1 w-full border border-blue-300 rounded bg-white text-blue-800 shadow-lg z-50">
          {normalized.map((opt) => (
            <div
              key={opt.value}
              className={`px-3 py-2 cursor-pointer hover:bg-blue-100 ${opt.value === value ? "bg-blue-50 font-semibold" : ""}`}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
