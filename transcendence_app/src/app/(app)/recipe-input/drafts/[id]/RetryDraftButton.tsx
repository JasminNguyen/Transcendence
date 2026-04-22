"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionButton } from "@/components/reusable-components/ActionButton";
import { ErrorMessage } from "@/components/reusable-components/ErrorMessage";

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
      const newId = data?.draftId;
      if (newId) {
        router.push(`/recipe-input/drafts/${newId}`);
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
    <div className="flex w-full flex-col gap-2 sm:w-auto">
      <ActionButton
        color="blue"
        onClick={handleRetry}
        disabled={isRetrying}
        className="w-full sm:w-auto"
      >
        {isRetrying ? "Re-parsing..." : "Re-parse with AI"}
      </ActionButton>
      <ErrorMessage error={error} />
    </div>
  );
}
