"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionButton } from "@/components/reusable-components/ActionButton";
import { ErrorMessage } from "@/components/reusable-components/ErrorMessage";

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
    <div className="flex w-full flex-col gap-2 sm:w-auto">
      <ActionButton
        color="green"
        onClick={handlePublish}
        disabled={isPublishing}
        className="w-full sm:w-auto"
      >
        {isPublishing ? "Publishing..." : "Publish Recipe"}
      </ActionButton>
      <ErrorMessage error={error} />
    </div>
  );
}
