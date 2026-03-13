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

Append after the existing `GET` handler. No changes to `GET`.

### Imports needed

```ts
import { prisma } from "@/lib/prisma";           // shared singleton — same as existing GET handler
import { Prisma } from "@prisma/client";          // capital P — only needed for PrismaClientKnownRequestError
import type { DraftRecipe } from "@/lib/recipe/draftGenerator.types";
// NextResponse already imported
```

Note: `@prisma/client` exports the `PrismaClient` class and the `Prisma` namespace — not a `prisma` instance. Never import `{ prisma }` from `@prisma/client`.

### Logic

```
body: { draftId: string }

1. Fetch RecipeDraft (include rawInput) by draftId → 404 if missing
2. Cast draft.draft as DraftRecipe
3. Validate: meta.title non-empty, at least 1 ingredient with nameRaw
   → 400 with descriptive message if invalid
4. prisma.recipe.create({ name: meta.title, servings: parseInt(meta.servings) || null })
5. For each ingredient where nameRaw is non-empty:
   a. prisma.ingredient.upsert({ where: { name: nameRaw }, create: { name: nameRaw }, update: {} })
   b. try prisma.recipeIngredient.create({
        recipeId: recipe.id,
        ingredientId: ingredient.id,
        quantity: parseFloat(quantityRaw) || null,
        unit: unitRaw ?? null,
        unitId: resolvedUnitId ?? null,
        note: noteRaw ?? null,
        position: index,
      })
      catch PrismaClientKnownRequestError P2002 → skip, continue
6. return NextResponse.json({ recipeId: recipe.id }, { status: 201 })
```

### Key parsing notes

- `meta.servings` is a string like `"8 portions"` — use `parseInt`, fall back to `null`
- `quantityRaw` is a string like `"1/2"` — `parseFloat` returns `NaN` on fractions; use `null` for those (acceptable for MVP, raw line is preserved)
- Skip ingredients where `nameRaw` is null or empty string (don't throw)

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
