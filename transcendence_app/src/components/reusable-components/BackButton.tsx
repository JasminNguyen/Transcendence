import Link from "next/link";

interface BackButtonProps {
  href: string;
  label?: string;
}

/**
 * Navigates back to a specified route.
 * @param href - The route to navigate back to.
 * @param label - Optional label for the button (defaults to "← Back").
 */
export function BackButton({ href, label = "← Back" }: BackButtonProps) {
  return (
    <Link
      href={href}
      className="inline-block rounded-xl bg-slate-900 px-3 py-2 text-sm text-white
        transition-transform duration-300 hover:scale-105 hover:shadow
        hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
    >
      {label}
    </Link>
  );
}
