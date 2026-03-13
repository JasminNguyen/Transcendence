# Publish Flow — Implementation Plan

**Based on:** `docs/RecipeInput/recipePublishGaps.md`
**Target branch:** `Feat/recipe_input`
**Scope:** Two files, no migrations needed.

---

## Overview

Two changes close the publish gap:

1. Add `POST /api/recipes` handler to `src/app/api/recipes/route.ts`
2. Add `PublishDraftButton` client component + wire it into `src/app/(app)/recipeInput/drafts/[id]/page.tsx`

---

## Step 1 — `POST /api/recipes`

**File:** `transcendence_app/src/app/api/recipes/route.ts`

An incomplete stub already exists — replace it entirely. No changes to `GET`.

### Imports needed

```ts
import { prisma } from "@/lib/prisma";           // shared singleton — same as existing GET handler
import { Prisma } from "@prisma/client";          // capital P — only needed for PrismaClientKnownRequestError
import type { DraftRecipe } from "@/lib/recipe/draftGenerator.types";
// NextResponse already imported
```

Note: `@prisma/client` exports the `PrismaClient` class and the `Prisma` namespace — not a `prisma` instance. Never import `{ prisma }` from `@prisma/client`.

Note: The Prisma model is named `RecipeDraft` → accessor is `prisma.recipeDraft` (camelCase). Do **not** use `prisma.DraftRecipe`.

### Full handler

Replace the broken stub with this:

```ts
export async function POST(req: Request) {
  const { draftId } = await req.json();

  // 1. Fetch draft
  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id: draftId },          // key is `id`, body param is called draftId
  });
  if (!draftRecord) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  // 2. Cast the stored JSON — draft field contains a DraftRecipe directly
  const draft = draftRecord.draft as DraftRecipe;

  // 3. Validate
  if (!draft.meta.title?.trim()) {
    return NextResponse.json({ error: "Draft has no title" }, { status: 400 });
  }
  const validIngredients = draft.ingredients.filter((i) => i.nameRaw?.trim());
  if (validIngredients.length === 0) {
    return NextResponse.json({ error: "Draft has no ingredients" }, { status: 400 });
  }

  // 4. Create Recipe row
  //    servings is stored as a string like "8 portions" — parseInt handles that
  const recipe = await prisma.recipe.create({
    data: {
      name: draft.meta.title.trim(),
      servings: draft.meta.servings ? parseInt(draft.meta.servings) || null : null,
    },
  });

  // 5. Create ingredient rows, skip duplicates
  for (const [index, ing] of validIngredients.entries()) {
    const ingredient = await prisma.ingredient.upsert({
      where:  { name: ing.nameRaw! },
      create: { name: ing.nameRaw! },
      update: {},
    });

    const qty = parseFloat(ing.quantityRaw ?? "");   // NaN on fractions → we use null below

    try {
      await prisma.recipeIngredient.create({
        data: {
          recipeId:     recipe.id,
          ingredientId: ingredient.id,
          quantity:     Number.isFinite(qty) ? qty : null,
          unit:         ing.unitRaw   ?? null,
          unitId:       ing.resolvedUnitId ?? null,
          note:         ing.noteRaw   ?? null,
          position:     index,
        },
      });
    } catch (e) {
      // @@unique([recipeId, ingredientId]) violation — duplicate, skip
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        continue;
      }
      throw e;
    }
  }

  // 6. Done
  return NextResponse.json({ recipeId: recipe.id }, { status: 201 });
}
```

### Notes

- `draftRecord.draft` is a `DraftRecipe` directly (not `DraftGenerationResult`). The generator stores `enrichedDraft` (the DraftRecipe) in that column; model, promptVersion etc. are separate columns.
- `where: { id: draftId }` — the primary key on RecipeDraft is `id`, not `draftId`.
- `parseFloat` returns `NaN` on fractions like `"1/2"` — `Number.isFinite` collapses those to `null`. The raw line is preserved in `originalLine` for future use.
- The `include: { rawInput: true }` in the old stub is unnecessary for publish — removed.

---

## Step 2 — `PublishDraftButton` component

**New file:** `transcendence_app/src/app/(app)/recipeInput/drafts/[id]/PublishDraftButton.tsx`

```tsx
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
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
```

---

## Step 3 — Wire button into draft viewer page

**File:** `transcendence_app/src/app/(app)/recipeInput/drafts/[id]/page.tsx`

1. Import `PublishDraftButton` at the top
2. Replace the single `RetryDraftButton` with a flex row containing both buttons:

```tsx
import PublishDraftButton from "./PublishDraftButton";

// replace:
<RetryDraftButton draftId={id} />

// with:
<div className="flex items-center gap-2">
  <RetryDraftButton draftId={id} />
  <PublishDraftButton draftId={id} />
</div>
```

---

## Redirect URL

Use `/recipe/${recipeId}` — singular. The page exists at `src/app/(app)/recipe/[id]/page.tsx`.
Do **not** use `/recipes/` (plural).

---

## What does NOT need to change

- Prisma schema — no migration needed
- `resolvedUnitId` is already stored in the draft JSON by `resolveDraftUnits()`
- `PATCH /api/drafts/:id` — leave as-is
- `GET /api/recipes` — leave as-is

---

## Acceptance

- [ ] Paste a recipe → get draft → click "Publish recipe" → redirected to `/recipe/[id]` with name visible
- [ ] Duplicate ingredient in draft → publish succeeds (P2002 skipped, no 500)
- [ ] Draft with no ingredients → publish returns 400
- [ ] Draft with empty title → publish returns 400
