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

### Full handler

Replace the broken stub with this. Existing `GET` and all imports at the top of the file stay as-is.

```ts
export async function POST(req: Request) {
  const { draftId } = await req.json();

  // 1. Fetch draft
  const draftRecord = await prisma.recipeDraft.findUnique({
    where: { id: draftId },          // primary key on RecipeDraft is `id`
  });
  if (!draftRecord) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  // 2. Cast the stored JSON — draft column contains a DraftRecipe directly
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

    const qty = parseFloat(ing.quantityRaw ?? "");   // NaN on fractions — handled below

    try {
      await prisma.recipeIngredient.create({
        data: {
          recipeId:     recipe.id,
          ingredientId: ingredient.id,
          quantity:     Number.isFinite(qty) ? qty : null,
          unit:         ing.unitRaw          ?? null,
          unitId:       ing.resolvedUnitId   ?? null,
          note:         ing.noteRaw          ?? null,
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

  return NextResponse.json({ recipeId: recipe.id }, { status: 201 });
}
```

### Additional imports needed at the top of the file

`DraftRecipe` and `Prisma` are not yet imported. Add them:

```ts
import type { DraftRecipe } from "@/lib/recipe/draftGenerator.types";
import { Prisma } from "@prisma/client";
```

`prisma` and `NextResponse` are already there.

### Key facts about the data

- `draftRecord.draft` is a `DraftRecipe` directly. The generator stores the enriched draft object in that column; `model`, `promptVersion` etc. are separate columns on `RecipeDraft`.
- `where: { id: draftId }` — the primary key on `RecipeDraft` is `id` (cuid). The body param is named `draftId` by convention but maps to the `id` column.
- `meta.servings` is a string like `"8 portions"` — `parseInt` extracts the number, returns `NaN` for null/empty, `|| null` converts that to null.
- `quantityRaw` is a string like `"1/2"` — `parseFloat` returns `NaN` on fractions. `Number.isFinite` collapses NaN to null. Raw text is preserved in `originalLine` for display.
- `resolvedUnitId` is already populated in the stored draft by `resolveDraftUnits()` — no extra lookup needed.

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
2. Add it alongside `RetryDraftButton` in the header section:

```tsx
import PublishDraftButton from "./PublishDraftButton";

// inside the flex header div, next to RetryDraftButton:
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
