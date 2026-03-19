"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RetryDraftButton({ draftId }: { draftId: string }) {
  const router = useRouter();
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRetry() {
    setIsRetrying(true);
    setError(null);

    const res = await fetch(`/api/drafts/${draftId}/retry`, { method: "POST" });

    if (res.ok) {
      const data = await res.json();
      const newId = data?.draft?.id;
      if (newId) {
        router.push(`/recipeInput/drafts/${newId}`);
      } else {
        setError("Retry succeeded but no draft id returned.");
        setIsRetrying(false);
      }
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Retry failed. Please try again.");
      setIsRetrying(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleRetry}
        disabled={isRetrying}
        className="rounded-xl bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isRetrying ? "Re-parsing..." : "Re-parse with AI"}
      </button>
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Something went wrong</p>
          <p className="mt-1 text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
}
