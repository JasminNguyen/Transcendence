"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DiscardDraftButton({ draftId }: { draftId: string }) {
  const router = useRouter();
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDiscard() {
    if (!window.confirm("Discard this draft?")) return;
    setIsDiscarding(true);
    setError(null);
    try {
      const res = await fetch(`/api/drafts/${draftId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/recipeInput");
      } else {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Discard failed. Please try again.");
      }
    } catch {
      setError("Network error. Is the server running?");
    } finally {
      setIsDiscarding(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleDiscard}
        disabled={isDiscarding}
        className="rounded-xl bg-red-100 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isDiscarding ? "Discarding..." : "Discard draft"}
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
