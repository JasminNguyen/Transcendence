"use client";

import { AppButton } from "./AppButton";

interface BackButtonProps {
  href: string;
  label?: string;
}

/**
 * Navigates back to a specified route.
 * @param href - The route to navigate back to.
 * @param label - Optional label for the button (defaults to "Back").
 */
export function BackButton({ href, label = "Back" }: BackButtonProps) {
  return <AppButton href={href}>{label}</AppButton>;
}
