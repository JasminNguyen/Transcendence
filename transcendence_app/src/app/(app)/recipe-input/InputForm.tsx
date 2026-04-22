"use client";

import { InputArea } from "@/components/reusable-components/InputArea";
import { ErrorMessage } from "@/components/reusable-components/ErrorMessage";
import {
  RAW_RECIPE_MAX_LENGTH,
  RAW_RECIPE_TRIMMED_MIN_LENGTH,
} from "@/lib/recipe-input/inputValidation";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

type RateLimitState = { limit: number; resetAt: string } | null;

function usePrepareSubmit(onSuccess: (draftId: string) => void) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimitState>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError(null);
    setRateLimit(null);

    const formData = new FormData(e.currentTarget);
    const rawText = String(formData.get("rawText") ?? "");
    const trimmedLength = rawText.trim().length;

    if (trimmedLength < RAW_RECIPE_TRIMMED_MIN_LENGTH) {
      setError(
        `Please provide at least ${RAW_RECIPE_TRIMMED_MIN_LENGTH} after trimming whitespace characters.`
      );
      setIsSubmitting(false);
      return;
    }

    if (trimmedLength > RAW_RECIPE_MAX_LENGTH) {
      setError(`Input is too long. Maximum is ${RAW_RECIPE_MAX_LENGTH} characters.`);
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/drafts/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, sourceType: "PASTE" }),
      });

      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

      if (response.status === 429) {
        setRateLimit({ limit: data.limit as number, resetAt: data.resetAt as string });
        setIsSubmitting(false);
        return;
      }

      if (!response.ok) {
        setError((data.error as string | undefined) ?? "Something went wrong. Please try again.");
        setIsSubmitting(false);
        return;
      }

      onSuccess(data.draftId as string);
    } catch {
      setError("Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  }

  return { isSubmitting, error, rateLimit, handleSubmit };
}

export default function InputForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefill = searchParams.get("text") ?? undefined;
  const { isSubmitting, error, rateLimit, handleSubmit } = usePrepareSubmit((draftId) =>
    router.push(`/recipe-input/drafts/${draftId}`)
  );

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      <InputArea
        label="Raw Recipe Input"
        id="rawText"
        placeholder="Paste your recipe text here..."
        required
        rows={6}
        maxLength={RAW_RECIPE_MAX_LENGTH}
        defaultValue={prefill}
        className="w-full min-h-48 rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 disabled:shadow-none"
      />

      {rateLimit && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p className="font-medium">Daily limit reached ({rateLimit.limit} recipes/day)</p>
          <p className="mt-1 text-amber-700">
            Resets at midnight &mdash;{" "}
            {new Date(rateLimit.resetAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      )}

      <ErrorMessage error={error} />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-blue-200 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Submitting..." : "Generate Draft Recipe"}
      </button>
    </form>
  );
}
