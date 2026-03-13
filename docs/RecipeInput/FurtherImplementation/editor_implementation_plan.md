# Draft Editor — Detailed Implementation Plan

**Status:** DEFERRED (2026-03-11) — MVP going straight to publish from read-only viewer; full editor to be added after publish flow is validated
**Replaces:** `draft_editor_plan.md` (high-level planning)
**Branch:** `Feat/recipe_input`

---

## What We're Building

The current draft page at `/recipeInput/drafts/[id]` is read-only. We're turning it into an editable form where the user:

1. Sees what the AI parsed (title, servings, time, ingredients, steps)
2. Corrects anything wrong — inline, directly in the table
3. Saves and/or publishes the recipe to the DB

The user never sees JSON. The form fields map 1:1 to the `DraftRecipe` shape internally.

---

## UX Layout (reference)

```
┌─────────────────────────────────────────────────────┐
│  [Banana Bread              ]    Servings: [8]       │
│  Time: [60 min]                                      │
│  ⚠ 2 issues found (unit not recognized: "Prise")    │
├─────────────────────────────────────────────────────┤
│  Ingredients                                         │
│  ┌──────┬──────────┬──────────────────┬───┐         │
│  │ 200  │ g        │ Mehl             │ × │         │
│  │ 3    │          │ Eier             │ × │         │
│  │ 1    │ Prise ⚠  │ Salz             │ × │         │
│  └──────┴──────────┴──────────────────┴───┘         │
│  + Add ingredient                                    │
├─────────────────────────────────────────────────────┤
│  Steps                                               │
│  1. [Mehl, Eier und Salz vermischen...         ] ×  │
│  2. [Bei 180°C ca. 45 Minuten backen...        ] ×  │
│  + Add step                                          │
├─────────────────────────────────────────────────────┤
│  ▸ Show original text                                │
│                          [Save]  [Publish recipe →] │
└─────────────────────────────────────────────────────┘
```

**Key UX rules:**
- All inputs are inline — no modals, no separate edit mode
- Issues shown as yellow/red warning chips above ingredients; rows with parse problems get a colored left border
- Source text is a `<details>` element at the bottom — safety net, not primary UI
- Save persists the draft JSON; Publish creates the Recipe record and redirects
- `resolvedUnitId` is invisible to the user — used internally on publish

---

## JSON → UI field mapping

| `DraftRecipe` field | UI element |
|---|---|
| `meta.title` | Text input replacing `<h1>` |
| `meta.servings` | Small text input |
| `meta.time` | Text input |
| `ingredients[i].quantityRaw` | Narrow input, col 1 |
| `ingredients[i].unitRaw` | Narrow input, col 2 (warn border if `resolvedUnitId` is null) |
| `ingredients[i].nameRaw` | Wide input, col 3 |
| `ingredients[i].noteRaw` | (optional) narrow input, col 4 |
| `ingredients[i].resolvedUnitId` | Not shown — preserved in state, used on publish |
| `steps[i].text` | Auto-growing textarea |
| `issues[]` | Warning chips above ingredients list |
| `confidence`, `parseStatus` | Not shown in editor (no user value) |

---

## Files to Create / Modify

| File | Action | Notes |
|---|---|---|
| `src/app/api/drafts/[id]/route.ts` | **Create** | GET + PATCH handlers |
| `src/app/api/recipes/route.ts` | **Modify** | Add POST handler |
| `src/app/(app)/recipeInput/drafts/[id]/page.tsx` | **Modify** | Pass data as props to DraftEditor |
| `src/app/(app)/recipeInput/drafts/[id]/DraftEditor.tsx` | **Create** | Main client editor component |
| `src/app/(app)/recipeInput/drafts/[id]/IngredientRow.tsx` | **Create** | Single editable ingredient row |

`RetryDraftButton.tsx` — keep as-is.

---

## Step-by-Step Implementation

---

### Step 1 — `GET /api/drafts/[id]`

**File:** `src/app/api/drafts/[id]/route.ts`

```ts
export async function GET(req, { params }) {
  const { id } = await params;
  const draft = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });
  if (!draft) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(draft);
}
```

Simple. No Zod needed — it's a read, not user input.

---

### Step 2 — `PATCH /api/drafts/[id]`

**File:** same as GET, add PATCH handler.

Body schema (Zod inline):
```ts
const PatchBody = z.object({
  draft: z.object({
    meta: z.object({
      title: z.string().nullable(),
      servings: z.string().nullable(),
      time: z.string().nullable(),
    }),
    ingredients: z.array(z.object({
      originalLine: z.string(),
      quantityRaw: z.string().nullable(),
      unitRaw: z.string().nullable(),
      nameRaw: z.string().nullable(),
      noteRaw: z.string().nullable(),
      parseStatus: z.string(),
      confidence: z.number().nullable().optional(),
      resolvedUnitId: z.number().nullable().optional(),
    })),
    steps: z.array(z.object({ text: z.string(), confidence: z.number().nullable().optional() })),
    issues: z.array(z.object({ code: z.string(), message: z.string(), severity: z.enum(["info", "warning", "error"]) })),
    confidence: z.number(),
  }),
});
```

Handler:
```ts
export async function PATCH(req, { params }) {
  const { id } = await params;
  const body = PatchBody.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error }, { status: 400 });

  const updated = await prisma.recipeDraft.update({
    where: { id },
    data: { draft: body.data.draft },
  });
  return NextResponse.json({ id: updated.id });
}
```

---

### Step 3 — `POST /api/recipes`

**File:** `src/app/api/recipes/route.ts` — add POST handler alongside existing GET.

Body: `{ draftId: string }`

Pipeline:
```
1. Fetch RecipeDraft by draftId (include rawInput for title fallback)
2. Cast draft JSON to DraftRecipe
3. Validate: non-empty title, at least 1 ingredient with a name
4. prisma.recipe.create({ name, servings (parseInt), desc: null })
5. For each ingredient:
   a. prisma.ingredient.upsert({ where: { name: nameRaw }, create: { name: nameRaw }, update: {} })
   b. prisma.recipeIngredient.create({
        recipeId, ingredientId,
        quantity: parseFloat(quantityRaw) or null,
        unit: unitRaw,
        unitId: resolvedUnitId ?? null,
        note: noteRaw,
        position: index
      })
6. Return { recipeId }
```

Notes:
- `servings` in `DraftRecipe` is a string (`"8 portions"`) — `parseInt` it, fall back to `null` if not a number.
- `RecipeIngredient` has `@@unique([recipeId, ingredientId])` — if the same ingredient appears twice, the second upsert will fail. Handle by catching unique constraint error and skipping, or by allowing duplicates with a note suffix. Decision: skip duplicates for MVP.

---

### Step 4 — Refactor `page.tsx`

Current `page.tsx` does all the display work inline. After refactor:

```ts
// page.tsx — server component, fetch only
export default async function DraftPage({ params }) {
  const { id } = await params;
  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });
  if (!draftRecord) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <DraftEditor
        draftId={draftRecord.id}
        initialDraft={draftRecord.draft as DraftRecipe}
        sourceText={draftRecord.rawInput.cleanedText ?? draftRecord.rawInput.rawText}
      />
    </main>
  );
}
```

Props passed to `DraftEditor`:
- `draftId: string` — for PATCH/publish calls
- `initialDraft: DraftRecipe` — initial state
- `sourceText: string` — for the collapsible source drawer

---

### Step 5 — `DraftEditor.tsx` (main client component)

**File:** `src/app/(app)/recipeInput/drafts/[id]/DraftEditor.tsx`

```tsx
"use client";
import { useState } from "react";
import { DraftRecipe, DraftIngredient } from "@/lib/recipe/draftGenerator.types";
import IngredientRow from "./IngredientRow";

export default function DraftEditor({ draftId, initialDraft, sourceText }) {
  const [draft, setDraft] = useState<DraftRecipe>(initialDraft);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Meta field updater
  function setMeta(field: keyof DraftRecipe["meta"], value: string) {
    setDraft(d => ({ ...d, meta: { ...d.meta, [field]: value } }));
  }

  // Ingredient updater
  function setIngredient(idx: number, updated: DraftIngredient) {
    setDraft(d => {
      const ingredients = [...d.ingredients];
      ingredients[idx] = updated;
      return { ...d, ingredients };
    });
  }

  function addIngredient() {
    setDraft(d => ({
      ...d,
      ingredients: [...d.ingredients, {
        originalLine: "", quantityRaw: "", unitRaw: "",
        nameRaw: "", noteRaw: "", parseStatus: "manual", confidence: null,
      }],
    }));
  }

  function removeIngredient(idx: number) {
    setDraft(d => ({ ...d, ingredients: d.ingredients.filter((_, i) => i !== idx) }));
  }

  // Step updater
  function setStep(idx: number, text: string) {
    setDraft(d => {
      const steps = [...d.steps];
      steps[idx] = { ...steps[idx], text };
      return { ...d, steps };
    });
  }

  function addStep() {
    setDraft(d => ({ ...d, steps: [...d.steps, { text: "", confidence: null }] }));
  }

  function removeStep(idx: number) {
    setDraft(d => ({ ...d, steps: d.steps.filter((_, i) => i !== idx) }));
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    const res = await fetch(`/api/drafts/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft }),
    });
    setSaving(false);
    setFeedback(res.ok ? "Saved." : "Save failed.");
  }

  async function handlePublish() {
    setPublishing(true);
    setFeedback(null);
    // Save first, then publish
    await fetch(`/api/drafts/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft }),
    });
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId }),
    });
    if (res.ok) {
      const { recipeId } = await res.json();
      window.location.href = `/recipes/${recipeId}`;
    } else {
      setPublishing(false);
      setFeedback("Publish failed.");
    }
  }

  const hasIssues = draft.issues.length > 0;

  return (
    <div className="flex flex-col gap-6">

      {/* Header: meta fields */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <input
            className="flex-1 text-3xl font-semibold text-slate-900 outline-none border-b border-transparent focus:border-slate-300"
            value={draft.meta.title ?? ""}
            onChange={e => setMeta("title", e.target.value)}
            placeholder="Recipe title"
          />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Servings:
            <input
              className="w-16 rounded border border-slate-200 px-2 py-1 text-sm"
              value={draft.meta.servings ?? ""}
              onChange={e => setMeta("servings", e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Time:
            <input
              className="w-24 rounded border border-slate-200 px-2 py-1 text-sm"
              value={draft.meta.time ?? ""}
              onChange={e => setMeta("time", e.target.value)}
            />
          </label>
        </div>

        {/* Issues strip */}
        {hasIssues && (
          <div className="mt-4 flex flex-wrap gap-2">
            {draft.issues.map((issue, i) => (
              <span
                key={i}
                className={`rounded px-2 py-1 text-xs font-medium ${
                  issue.severity === "error" ? "bg-red-100 text-red-700" :
                  issue.severity === "warning" ? "bg-yellow-100 text-yellow-700" :
                  "bg-slate-100 text-slate-600"
                }`}
              >
                {issue.message}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Ingredients */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Ingredients</h2>
        <div className="flex flex-col gap-1">
          {draft.ingredients.map((ing, idx) => (
            <IngredientRow
              key={idx}
              ingredient={ing}
              onChange={updated => setIngredient(idx, updated)}
              onRemove={() => removeIngredient(idx)}
            />
          ))}
        </div>
        <button
          onClick={addIngredient}
          className="mt-3 text-sm text-slate-500 hover:text-slate-700"
        >
          + Add ingredient
        </button>
      </section>

      {/* Steps */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Steps</h2>
        <div className="flex flex-col gap-2">
          {draft.steps.map((step, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="mt-2 w-5 shrink-0 text-right text-sm text-slate-400">{idx + 1}.</span>
              <textarea
                className="flex-1 resize-none rounded border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:border-slate-400"
                rows={2}
                value={step.text}
                onChange={e => setStep(idx, e.target.value)}
              />
              <button
                onClick={() => removeStep(idx)}
                className="mt-2 text-slate-300 hover:text-red-400 text-sm"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addStep}
          className="mt-3 text-sm text-slate-500 hover:text-slate-700"
        >
          + Add step
        </button>
      </section>

      {/* Source text (collapsible) */}
      <details className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <summary className="cursor-pointer text-sm text-slate-500">Show original text</summary>
        <pre className="mt-4 max-h-60 overflow-auto whitespace-pre-wrap rounded bg-slate-50 p-4 text-xs text-slate-600">
          {sourceText}
        </pre>
      </details>

      {/* Action bar */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
        <RetryDraftButton draftId={draftId} />
        <div className="flex items-center gap-3">
          {feedback && <span className="text-sm text-slate-500">{feedback}</span>}
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            onClick={handlePublish}
            disabled={publishing}
            className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {publishing ? "Publishing..." : "Publish recipe →"}
          </button>
        </div>
      </div>

    </div>
  );
}
```

---

### Step 6 — `IngredientRow.tsx`

**File:** `src/app/(app)/recipeInput/drafts/[id]/IngredientRow.tsx`

```tsx
"use client";
import { DraftIngredient } from "@/lib/recipe/draftGenerator.types";

type Props = {
  ingredient: DraftIngredient;
  onChange: (updated: DraftIngredient) => void;
  onRemove: () => void;
};

export default function IngredientRow({ ingredient, onChange, onRemove }: Props) {
  const hasUnitWarning = ingredient.unitRaw && !ingredient.resolvedUnitId;

  function set(field: keyof DraftIngredient, value: string) {
    onChange({ ...ingredient, [field]: value });
  }

  return (
    <div className={`flex gap-2 items-center rounded px-2 py-1 ${hasUnitWarning ? "border-l-2 border-yellow-400" : ""}`}>
      <input
        className="w-16 rounded border border-slate-200 px-2 py-1 text-sm text-right"
        value={ingredient.quantityRaw ?? ""}
        onChange={e => set("quantityRaw", e.target.value)}
        placeholder="qty"
      />
      <input
        className={`w-20 rounded border px-2 py-1 text-sm ${hasUnitWarning ? "border-yellow-300 bg-yellow-50" : "border-slate-200"}`}
        value={ingredient.unitRaw ?? ""}
        onChange={e => set("unitRaw", e.target.value)}
        placeholder="unit"
      />
      <input
        className="flex-1 rounded border border-slate-200 px-2 py-1 text-sm"
        value={ingredient.nameRaw ?? ""}
        onChange={e => set("nameRaw", e.target.value)}
        placeholder="ingredient name"
      />
      <button
        onClick={onRemove}
        className="text-slate-300 hover:text-red-400 text-sm px-1"
      >
        ×
      </button>
    </div>
  );
}
```

---

## Implementation Order

1. `GET /api/drafts/[id]` — 15 min
2. `PATCH /api/drafts/[id]` — 20 min
3. `POST /api/recipes` — 45 min (ingredient upsert pipeline)
4. `IngredientRow.tsx` — 20 min
5. `DraftEditor.tsx` — 45 min
6. Refactor `page.tsx` — 15 min
7. Smoke test full flow: paste → draft → edit → publish → redirect — 20 min

**Total estimate: ~3h**

---

## Edge Cases to Handle

| Case | Handling |
|---|---|
| Same ingredient appears twice | Catch unique constraint on `[recipeId, ingredientId]`, skip second occurrence |
| `servings` can't be parsed to int | `null` for `Recipe.servings` |
| `nameRaw` is empty on publish | Block publish, highlight empty rows |
| `resolvedUnitId` lost on edit | On PATCH, preserve whatever is in state — user editing `unitRaw` does NOT re-resolve units at this stage |
| Draft not found on PATCH | 404 |

---

## Out of Scope (confirmed)

- Unit re-resolution when user edits `unitRaw` (would need to call resolution pipeline again)
- Drag-to-reorder (add after MVP)
- Serving scaling
- Image upload
- `noteRaw` column (can add to `IngredientRow` easily later, leave out for now to keep the table narrow)
