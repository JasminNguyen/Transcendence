"use client";

import { TimeOption } from "./useFridgeForm";

interface TimeSelectorProps {
  value: TimeOption;
  onChange: (option: TimeOption) => void;
}

/**
 * Renders time-preference buttons and forwards selection changes.
 *
 * @param value - Active time option.
 * @param onChange - Callback invoked when the option changes.
 */
export function TimeSelector({ value, onChange }: TimeSelectorProps) {
  return (
    <div className="flex gap-3">
      {(["fast", "full"] as TimeOption[]).map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-colors ${
            value === opt
              ? "bg-blue-500 text-white"
              : "bg-white border border-blue-300 text-blue-700 hover:bg-blue-50"
          }`}
        >
          {opt === "fast" ? "⚡ Fast (< 30 min)" : "🍳 I have time"}
        </button>
      ))}
    </div>
  );
}
