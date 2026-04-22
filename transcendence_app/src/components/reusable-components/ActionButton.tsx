import React from "react";

type Color = "red" | "green" | "blue";

const COLOR_CLASSES: Record<Color, string> = {
  red: "bg-red-100 text-red-700 hover:bg-red-200 focus-visible:ring-red-300",
  green: "bg-green-100 text-green-700 hover:bg-green-200 focus-visible:ring-green-300",
  blue: "bg-blue-100 text-blue-700 hover:bg-blue-200 focus-visible:ring-blue-300",
};

interface ActionButtonProps {
  color: Color;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Styled action button with color variants for destructive/confirm/neutral actions.
 * Always renders as type="button" to avoid accidental form submission.
 * @param color Visual variant: "red" (destructive), "green" (confirm), "blue" (neutral).
 * @param onClick Click handler.
 * @param disabled When true, shows not-allowed cursor and reduced opacity.
 */
export function ActionButton({ color, onClick, disabled, children, className }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${COLOR_CLASSES[color]} ${className ?? ""}`}
    >
      {children}
    </button>
  );
}
