import React from "react";

interface NumberSelectorProps {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (newValue: number) => void;
  className?: string;
}

export const NumberSelector: React.FC<NumberSelectorProps> = ({
  label,
  value,
  min = 1,
  max = 100,
  step = 1,
  onChange,
  className = "text-blue-800 text-sm ",
}) => {
  const increment = () => onChange(Math.min(value + step, max));
  const decrement = () => onChange(Math.max(value - step, min));

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {label && <span className="font-medium">{label}</span>}
      <button
        type="button"
        onClick={decrement}
        className="px-2 py-1 rounded bg-blue-200 text-blue-800 hover:bg-blue-300"
      >
        -
      </button>
      <span className="px-3">{value}</span>
      <button
        onClick={increment}
        className="px-2 py-1 rounded bg-blue-200 text-blue-800 hover:bg-blue-300"
        type="button"
      >
        +
      </button>
    </div>
  );
};
