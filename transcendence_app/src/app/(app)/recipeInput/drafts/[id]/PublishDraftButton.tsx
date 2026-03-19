"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function PublishDraftButton({ draftId }: { draftId: string }) {
  const router = useRouter();
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    setIsPublishing(true);
    setError(null);
    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/recipe/${data.recipeId}`);
      } else {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Publish failed. Please try again.");
      }
    } catch {
      setError("Network error. Is the server running?");
    } finally {
      setIsPublishing(false);
    }
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handlePublish}
        disabled={isPublishing}
        className="rounded-xl bg-green-100 px-4 py-2 text-sm font-medium text-green-700 transition hover:bg-green-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPublishing ? "Publishing..." : "Publish recipe"}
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
