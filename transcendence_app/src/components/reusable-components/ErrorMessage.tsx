interface ErrorMessageProps {
  error: string | null;
}

/**
 * Displays a styled error message box. Renders nothing when error is null.
 * @param error The error string to display, or null to render nothing.
 */
export function ErrorMessage({ error }: ErrorMessageProps) {
  if (!error) return null;
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1 text-red-600">{error}</p>
    </div>
  );
}
