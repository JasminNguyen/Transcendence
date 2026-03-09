"use client";
import { InputArea } from "../../../components/reusable-components/InputArea"
import { useRouter } from "next/navigation";
import { useState } from "react";


export default function InputForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const rawText = String(formData.get("rawText") ?? "");

    const res = await fetch("/api/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rawText, sourceType: "PASTE" }),
    });

    if (res.ok) {
      const data = await res.json();
      const draftId = data?.draft?.id;
      if (draftId) {
        router.push(`/recipeInput/drafts/${draftId}`);
      } else {
        setError("Draft created, but no draft id returned.");
      }
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Something went wrong. Please try again.");
    }

    setIsSubmitting(false);
  }

  return (
    <>
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <p className="text-lg font-semibold text-slate-900">
              Processing your recipe...
            </p>
            <p className="mt-2 text-sm text-slate-600">
              This can take up to a minute. You can keep this tab open.
            </p>
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-blue-400" />
            </div>
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <InputArea
          label="Raw Recipe Input"
          id="rawText"
          placeholder="Paste your recipe text here..."
          required
          as="textarea"
          rows={6}
          className="w-full min-h-48 rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 disabled:shadow-none"
        />

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-medium">Something went wrong</p>
            <p className="mt-1 text-red-600">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-blue-200 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Generating..." : "Generate Draft Recipe"}
        </button>
      </form>
    </>
  );
}
