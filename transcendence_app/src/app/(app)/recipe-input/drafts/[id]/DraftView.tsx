"use client";

import { useEffect, useState } from "react";
import RetryDraftButton from "./RetryDraftButton";
import PublishDraftButton from "./PublishDraftButton";
import DiscardDraftButton from "./DiscardDraftButton";

export type DraftJson = {
  meta?: {
    title?: string | null;
    servings?: string | null;
    time?: string | null;
    descShort?: string | null;
  };
  ingredients?: Array<{
    originalLine?: string;
    quantityRaw?: string | null;
    unitRaw?: string | null;
    nameRaw?: string | null;
    noteRaw?: string | null;
    parseStatus?: string;
    confidence?: number | null;
  }>;
  steps?: Array<{ text?: string; confidence?: number | null }>;
  issues?: Array<{ code?: string; message?: string; severity?: "info" | "warning" | "error" }>;
  confidence?: number;
};

function tryParsePartial(text: string): DraftJson | null {
  try {
    return JSON.parse(text) as DraftJson;
  } catch {}
  for (const suffix of ['"}]}', '"]}', "}]}", "}}"]) {
    try {
      return JSON.parse(text + suffix) as DraftJson;
    } catch {}
  }
  return null;
}

type Props = {
  draftId: string;
  initialStatus: "GENERATING" | "COMPLETE" | "FAILED";
  initialDraft: DraftJson | null;
};

/**
 * Manages SSE connection to /api/drafts/[id]/generate and streams draft content into state.
 * Skips the fetch entirely if initialStatus is not GENERATING.
 */
function useDraftStream(
  draftId: string,
  initialStatus: "GENERATING" | "COMPLETE" | "FAILED",
  initialDraft: DraftJson | null
) {
  const [draft, setDraft] = useState<DraftJson | null>(initialDraft);
  const [isStreaming, setIsStreaming] = useState(initialStatus === "GENERATING");
  const [streamError, setStreamError] = useState<string | null>(null);

  useEffect(() => {
    if (initialStatus !== "GENERATING") return;

    const abortController = new AbortController();

    async function run() {
      const response = await fetch(`/api/drafts/${draftId}/generate`, {
        signal: abortController.signal,
      });

      if (!response.ok || !response.body) {
        setStreamError("Failed to start generation. Please try refreshing.");
        setIsStreaming(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (abortController.signal.aborted) return;
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const parts = sseBuffer.split("\n\n");
        sseBuffer = parts.pop() ?? "";

        for (const part of parts) {
          const dataLine = part.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          const raw = dataLine.slice(6).trim();
          if (raw === "[DONE]") {
            setIsStreaming(false);
            return;
          }

          let event: { type: string; text?: string; message?: string };
          try {
            event = JSON.parse(raw);
          } catch {
            continue;
          }

          if (event.type === "delta" && event.text) {
            accumulated += event.text;
            const partial = tryParsePartial(accumulated);
            if (partial) setDraft(partial);
          } else if (event.type === "already_complete") {
            const res = await fetch(`/api/drafts/${draftId}`, {
              signal: abortController.signal,
            });
            if (res.ok) {
              const record = await res.json();
              if (record.draft) setDraft(record.draft as DraftJson);
            }
            setIsStreaming(false);
            return;
          } else if (event.type === "complete") {
            const final = tryParsePartial(accumulated);
            if (final) setDraft(final);
            setIsStreaming(false);
            return;
          } else if (event.type === "error") {
            setStreamError(event.message ?? "Generation failed.");
            setIsStreaming(false);
            return;
          }
        }
      }

      setIsStreaming(false);
    }

    run().catch((err) => {
      if (!abortController.signal.aborted) {
        setStreamError(err instanceof Error ? err.message : "An unexpected error occurred.");
        setIsStreaming(false);
      }
    });

    return () => {
      abortController.abort();
    };
  }, [draftId, initialStatus]);

  return { draft, isStreaming, streamError };
}

type DraftContentGridProps = {
  ingredients: NonNullable<DraftJson["ingredients"]>;
  steps: NonNullable<DraftJson["steps"]>;
  isStreaming: boolean;
};

/**
 * Two-column card grid showing parsed ingredients and steps.
 * Renders skeleton loaders while isStreaming and no data is available.
 */
function DraftContentGrid({ ingredients, steps, isStreaming }: DraftContentGridProps) {
  return (
    <section className="mt-6 grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Ingredients</h2>
        {ingredients.length > 0 ? (
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            {ingredients.map((item, idx) => (
              <li key={idx} className="flex items-start justify-between gap-2">
                <span>
                  {item.originalLine ??
                    ([item.quantityRaw, item.unitRaw, item.nameRaw].filter(Boolean).join(" ") ||
                      "Unnamed ingredient")}
                </span>
                {!isStreaming && (
                  <span className="flex shrink-0 gap-1.5">
                    {item.parseStatus && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-500">
                        {item.parseStatus}
                      </span>
                    )}
                    {item.confidence != null && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-400">
                        {(item.confidence * 100).toFixed(0)}%
                      </span>
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : isStreaming ? (
          <div className="mt-4 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
          </div>
        ) : (
          <p className="mt-4 text-sm italic text-slate-400">No ingredients found in this recipe.</p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Steps</h2>
        {steps.length > 0 ? (
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {steps.map((step, idx) => (
              <li key={idx}>{(step.text ?? "").replace(/^\d+[.)]\s*/, "")}</li>
            ))}
          </ol>
        ) : isStreaming ? (
          <div className="mt-4 space-y-2">
            <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
          </div>
        ) : (
          <p className="mt-4 text-sm italic text-slate-400">No steps found in this recipe.</p>
        )}
      </div>
    </section>
  );
}

export default function DraftView({ draftId, initialStatus, initialDraft }: Props) {
  const { draft, isStreaming, streamError } = useDraftStream(draftId, initialStatus, initialDraft);

  const title =
    typeof draft?.meta?.title === "string" && draft.meta.title
      ? draft.meta.title
      : isStreaming
        ? "Generating..."
        : "Untitled recipe";
  const servings = draft?.meta?.servings ?? null;
  const time = draft?.meta?.time ?? null;
  const ingredients = Array.isArray(draft?.ingredients) ? draft.ingredients : [];
  const steps = Array.isArray(draft?.steps) ? draft.steps : [];
  const issues = Array.isArray(draft?.issues) ? draft.issues : [];
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");

  if (initialStatus === "FAILED" && !initialDraft && !streamError) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <section className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-red-800">Draft generation failed</h1>
          <p className="mt-2 text-sm text-red-700">
            The AI could not generate a draft for this input. You can retry or discard.
          </p>
          <div className="mt-4 flex gap-3">
            <RetryDraftButton draftId={draftId} />
            <DiscardDraftButton draftId={draftId} />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
            <div className="text-sm text-slate-600">
              {servings && <span>Servings: {servings}</span>}
              {servings && time && <span className="px-2">•</span>}
              {time && <span>Time: {time}</span>}
            </div>
          </div>
          {!isStreaming && (
            <div className="flex gap-2">
              <RetryDraftButton draftId={draftId} />
              <PublishDraftButton draftId={draftId} />
              <DiscardDraftButton draftId={draftId} />
            </div>
          )}
        </div>
        {isStreaming && (
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-full animate-pulse rounded-full bg-blue-400" />
          </div>
        )}
      </section>

      {streamError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Generation failed</p>
          <p className="mt-1 text-red-600">{streamError}</p>
          <div className="mt-3 flex gap-2">
            <RetryDraftButton draftId={draftId} />
            <DiscardDraftButton draftId={draftId} />
          </div>
        </div>
      )}

      {!isStreaming && errors.length > 0 && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">AI parsing failed</p>
          {errors.map((e, i) => (
            <p key={i} className="mt-1 text-red-600">
              {e.message ?? e.code}
            </p>
          ))}
          <p className="mt-2 text-red-500">
            Result was generated by the fallback parser and may be inaccurate. Use retry to try
            again.
          </p>
        </div>
      )}

      {!isStreaming && warnings.length > 0 && (
        <div className="mt-4 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          <p className="font-medium">Parsing warnings</p>
          {warnings.map((w, i) => (
            <p key={i} className="mt-1 text-yellow-700">
              {w.message ?? w.code}
            </p>
          ))}
        </div>
      )}

      <DraftContentGrid ingredients={ingredients} steps={steps} isStreaming={isStreaming} />
    </div>
  );
}
