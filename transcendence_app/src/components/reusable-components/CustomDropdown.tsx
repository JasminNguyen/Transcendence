import { useState, useRef, useEffect } from "react";
import type React from "react";

interface CustomDropdownProps {
  options: string[];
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

  const longestOptionLength = Math.max(...options.map((o) => o.length), value.length);
  const calculatedWidth = width ?? Math.max(100, longestOptionLength * 8); // rough px estimate

  return (
    <div ref={containerRef} className="relative inline-block">
      {label && <div className="text-blue-800 text-sm font-medium mb-1">{label}</div>}
      <div
        className="px-3 py-2 border border-blue-300 rounded cursor-pointer bg-white text-blue-800"
        style={{ width: calculatedWidth }}
        onClick={() => setOpen(!open)}
      >
        {value}
      </div>
      {open && (
        <div className="absolute mt-1 w-full border border-blue-300 rounded bg-white text-blue-800 shadow-lg z-10">
          {options.map((opt) => (
            <div
              key={opt}
              className={`px-3 py-2 cursor-pointer hover:bg-blue-100 ${opt === value ? "bg-blue-50 font-semibold" : ""}`}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
