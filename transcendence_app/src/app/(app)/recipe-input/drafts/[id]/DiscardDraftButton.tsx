"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionButton } from "@/components/reusable-components/ActionButton";
import { ErrorMessage } from "@/components/reusable-components/ErrorMessage";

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
        router.push("/recipe-input");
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
    <div className="flex w-full flex-col gap-2 sm:w-auto">
      <ActionButton
        color="red"
        onClick={handleDiscard}
        disabled={isDiscarding}
        className="w-full sm:w-auto"
      >
        {isDiscarding ? "Discarding..." : "Discard Draft"}
      </ActionButton>
      <ErrorMessage error={error} />
    </div>
  );
}
