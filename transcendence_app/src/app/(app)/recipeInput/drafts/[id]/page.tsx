import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import RetryDraftButton from "./RetryDraftButton";
import PublishDraftButton from "./PublishDraftButton";
import DiscardDraftButton from "./DiscardDraftButton";

type DraftJson = {
  meta?: {
    title?: string | null;
    servings?: string | null;
    time?: string | null;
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
  confidence?: number;
};

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!id) {
    notFound();
  }

  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id },
  });

  if (!draftRecord) {
    notFound();
  }

  const draft = (draftRecord.draft ?? {}) as DraftJson;
  const title =
    typeof draft.meta?.title === "string" && draft.meta.title.length > 0
      ? draft.meta.title
      : "Untitled recipe";
  const servings = draft.meta?.servings ?? null;
  const time = draft.meta?.time ?? null;
  const ingredients = Array.isArray(draft.ingredients) ? draft.ingredients : [];
  const steps = Array.isArray(draft.steps) ? draft.steps : [];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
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
          <RetryDraftButton draftId={id} />
          <PublishDraftButton draftId={id} />
          <DiscardDraftButton draftId={id} />
        </div>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Ingredients</h2>
          {ingredients.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No ingredients yet.</p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {ingredients.map((item, idx) => (
                <li
                  key={`${idx}-${item.originalLine ?? "ingredient"}`}
                  className="flex items-start justify-between gap-2"
                >
                  <span>{item.originalLine ?? "Unnamed ingredient"}</span>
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
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Steps</h2>
          {steps.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No steps yet.</p>
          ) : (
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
              {steps.map((step, idx) => (
                <li key={`${idx}-${step.text ?? "step"}`}>
                  {(step.text ?? "").replace(/^\d+[.)]\s*/, "")}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

    </main>
  );
}
