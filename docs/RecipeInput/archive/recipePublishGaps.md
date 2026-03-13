# Recipe Publish Flow — Gap Analysis

**Audited:** 2026-03-11
**Branch:** `Feat/recipe_input`

---

## Verdict

The straight-to-publish flow is **blocked**. Two pieces are missing. Everything else (schema, unit resolution, draft storage, recipe viewer) is in place.

---

## Blockers

### 1. `POST /api/recipes` — handler does not exist

**File:** `src/app/api/recipes/route.ts`

Only a `GET` handler exists (lines 15–36). There is no `POST`. The TODO "Done" list incorrectly marks this as complete.

What it needs to do:
```
1. Parse body: { draftId: string }
2. Fetch RecipeDraft by draftId (include rawInput)
3. Cast draft JSON to DraftRecipe
4. Validate: non-empty title, at least 1 ingredient with a nameRaw
5. Create Recipe: { name: meta.title, servings: parseInt(meta.servings) || null }
6. For each ingredient:
   a. prisma.ingredient.upsert({ where: { name: nameRaw }, create: { name: nameRaw }, update: {} })
   b. prisma.recipeIngredient.create({
        recipeId, ingredientId,
        quantity: parseFloat(quantityRaw) || null,
        unit: unitRaw,          // legacy String? column
        unitId: resolvedUnitId ?? null,
        note: noteRaw,
        position: index
      })
7. Return { recipeId }
```

Edge cases to handle:
- `servings` in DraftRecipe is a string (`"8 portions"`) — `parseInt`, fall back to `null`
- `@@unique([recipeId, ingredientId])` on RecipeIngredient — catch unique constraint if same ingredient appears twice; skip duplicate
- `nameRaw` empty on an ingredient row — skip that row (don't error)

### 2. Publish button — not in the draft viewer UI

**File:** `src/app/(app)/recipeInput/drafts/[id]/page.tsx`

Page is read-only. Only action available is `RetryDraftButton`. No publish trigger exists.

Needs: a client component (or inline `<form action>`) that:
- POSTs `{ draftId }` to `/api/recipes`
- On success, redirects to `/recipe/[recipeId]`
- On failure, shows an error message

---

## Redirect URL Discrepancy

The TODO and planning docs say redirect to `/recipes/[id]`. The actual recipe detail page is at **`/recipe/[id]`** (singular, no "s").

**File:** `src/app/(app)/recipe/[id]/page.tsx`

Fix: use `/recipe/${recipeId}` in the publish handler, not `/recipes/${recipeId}`.

---

## TODO File Correction Needed

`docs/RecipeInput/TODO` Done section marks `POST /api/recipes` as complete:

```
[x] POST /api/recipes — publish recipe from draft (ingredient upsert + RecipeIngredient rows)
```

This is **wrong** — the handler is missing. Move back to "in progress / next up".

---

## What Is Actually Done (confirmed by code)

| Item | File | Status |
|---|---|---|
| `GET /api/drafts` + draft query | `src/app/api/drafts/route.ts:11-19` | ✅ works |
| `POST /api/drafts` (full pipeline) | `src/app/api/drafts/route.ts:22-188` | ✅ works |
| `PATCH /api/drafts/[id]` | `src/app/api/drafts/route.ts:219-229` | ✅ implemented, unused — ready when editor is built |
| Draft retry | `src/app/api/drafts/[id]/retry/route.ts` | ✅ works |
| Draft viewer page | `src/app/(app)/recipeInput/drafts/[id]/page.tsx` | ✅ read-only display works |
| Recipe detail page | `src/app/(app)/recipe/[id]/page.tsx` | ✅ exists, is the redirect target |
| `resolvedUnitId` in DraftIngredient | `src/lib/recipe/draftGenerator.types.ts` | ✅ populated by resolveDraftUnits() |
| Prisma schema (Recipe, RecipeIngredient, Ingredient, Unit) | `prisma/schema.prisma` | ✅ correct, ready for publish |

---

## Implementation Order

1. Fix `POST /api/recipes` handler — `src/app/api/recipes/route.ts`
2. Add publish button to draft viewer — `src/app/(app)/recipeInput/drafts/[id]/page.tsx`
3. Fix redirect URL to `/recipe/[id]` (singular)
4. Correct the TODO Done list

---

## Out of Scope for This Fix

- `PATCH /api/drafts/:id` — already implemented, leave as-is for future editor
- Unit re-resolution on ingredient edit — deferred with editor
- `unitRaw → unitId` resolution in draftGenerator — separate TODO item, does not block publish (resolvedUnitId already stored in draft)
