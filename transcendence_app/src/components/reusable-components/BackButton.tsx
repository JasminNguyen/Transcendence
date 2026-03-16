import Link from "next/link";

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
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-xl bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-900 shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:bg-blue-200 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2"
    >
      {label}
    </Link>
  );
}
