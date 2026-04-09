import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

/**
 * Reusable button primitives.
 *
 * This file provides two components that share the same visual styling:
 * - `Button`: renders a native HTML `<button>`.
 * - `ButtonLink`: renders a Next.js `<Link>` that looks like a button.
 *
 * Why two components?
 * - Use a `<button>` for actions (submit a form, open a menu, trigger JS).
 * - Use a `<Link>` for navigation (go to another page/route).
 *
 * Styling is built from Tailwind class strings composed from:
 * - `BASE_CLASSES` (common look/behavior)
 * - `VARIANT_CLASSES` (color/theme)
 * - `SIZE_CLASSES` (padding/text size)
 */

export type ButtonVariant = "primary" | "surface" | "success" | "accent";
export type ButtonSize = "sm" | "md" | "lg";

type SharedButtonProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

/**
 * Classes shared by all button-like elements.
 *
 * Includes:
 * - layout (`inline-flex`, alignment)
 * - shape (`rounded-xl`)
 * - focus styles (`focus-visible:*`)
 * - disabled styles (`disabled:*`)
 */
const BASE_CLASSES =
  "inline-flex items-center justify-center rounded-xl font-medium transition focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Variant-specific classes.
 *
 * `Record<ButtonVariant, string>` ensures TypeScript enforces that:
 * - every `ButtonVariant` has an entry
 * - no extra keys are added by mistake
 */
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-slate-900 text-white hover:bg-slate-800 focus-visible:ring-slate-300",
  surface:
    "border border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50 focus-visible:border-slate-900 focus-visible:ring-slate-200",
  success: "bg-green-200 text-slate-900 hover:bg-green-300 focus-visible:ring-green-200",
  accent: "bg-pink-200 text-white hover:bg-pink-300 focus-visible:ring-pink-200",
};

/**
 * Size-specific classes.
 *
 * Kept separate so spacing and typography changes are centralized.
 */
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-2 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

/**
 * Builds the final `className` string for both `Button` and `ButtonLink`.
 *
 * Implementation notes:
 * - We build an array of class-string parts.
 * - `.filter(Boolean)` removes empty strings (e.g. when `fullWidth` is false).
 * - `.join(" ")` produces the final Tailwind-friendly class string.
 *
 * @param variant Visual theme of the button.
 * @param size Controls padding and text size.
 * @param fullWidth When true, stretches to `w-full`.
 * @param className Extra classes provided by the caller.
 * @returns A single space-separated `className`.
 */
function buildButtonClassName({
  variant,
  size,
  fullWidth,
  className,
}: {
  variant: ButtonVariant;
  size: ButtonSize;
  fullWidth: boolean;
  className: string;
}) {
  return [
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Props for the native `<button>` version.
 *
 * We combine our shared styling props with the standard HTML button attributes
 * (e.g. `onClick`, `disabled`, `aria-*`, etc.).
 */
export type ButtonProps = SharedButtonProps & ButtonHTMLAttributes<HTMLButtonElement>;

/**
 * A styled HTML `<button>`.
 *
 * Defaults:
 * - `type="button"` to avoid accidental form submission when used inside a `<form>`.
 */
export function Button({
  type = "button",
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buildButtonClassName({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Props for the link version.
 *
 * - Uses Next.js `Link` props for routing/navigation.
 * - We `Omit` `className` and `children` from `Link` because those are owned
 *   by `SharedButtonProps` and our internal styling.
 */
export type ButtonLinkProps = SharedButtonProps &
  Omit<ComponentProps<typeof Link>, "className" | "children">;

/**
 * A styled Next.js `<Link>` that looks like a button.
 *
 * Use this for navigation (changing routes) rather than triggering actions.
 */
export function ButtonLink({
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buildButtonClassName({ variant, size, fullWidth, className })} {...props}>
      {children}
    </Link>
  );
}
