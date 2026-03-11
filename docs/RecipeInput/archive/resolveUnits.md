# Wiring Unit Resolution — Implementation TODO

> Strategy: see `ingredient_unit_resolution_plan.md`
> This file tracks the concrete steps to wire `resolveDraftUnits` into the draft pipeline.

---

## Current state

| File | Status |
|---|---|
| `src/lib/recipe/draftGeneration.resolveUnit.ts` | Done — `buildUnitLookup`, `resolveUnitRaw`, `resolveDraftUnits` all implemented |
| `src/lib/recipe/draftGenerator.types.ts` | Needs `resolvedUnitId: number \| null` added to `DraftIngredient` |
| `src/app/api/drafts/route.ts` | Needs unit query + `resolveDraftUnits` call before save |
| `src/app/api/drafts/[id]/retry/route.ts` | Same wiring as above |

---

## Steps

### 1 — Add `resolvedUnitId` to the ingredient type

In `src/lib/recipe/draftGenerator.types.ts`, find `DraftIngredient` and add:

```ts
resolvedUnitId: number | null;
```

This is additive — existing code won't break.

---

### 2 — Wire into `POST /api/drafts` (`drafts/route.ts`)

There are two code paths in this file — both need the same treatment.

After `generateDraftFromText()` returns, before `prisma.recipeDraft.create()`:

```ts
import { buildUnitLookup, resolveDraftUnits } from "@/lib/recipe/draftGeneration.resolveUnit";

// after draftResult is available:
const units = await prisma.unit.findMany({
  select: { id: true, symbol: true, name: true, aliases: true },
});
const unitLookup = buildUnitLookup(units);
const enrichedDraft = resolveDraftUnits(draftResult.draft, unitLookup);

// then pass enrichedDraft instead of draftResult.draft to prisma.recipeDraft.create()
```

Both paths (new draft + hash-reuse path) need this — check both branches.

---

### 3 — Wire into `POST /api/drafts/[id]/retry` (`retry/route.ts`)

Same pattern. Query units, build lookup, enrich draft, save enriched.

---

### 4 — Verify in draft viewer

After wiring, open a draft in `/recipeInput/drafts/[id]` and check the raw draft JSON — each ingredient should now have `resolvedUnitId: <number>` or `resolvedUnitId: null` for unrecognized units.

Unresolved units (`null`) are expected for unusual inputs — that's fine for now.

---

## Not in scope here

- Ingredient name resolution (`nameRaw → ingredientId`) — deferred to publish flow
- Quantity parsing (`quantityRaw → Decimal`) — deferred to publish flow
- Caching the unit lookup across requests — premature, 24 rows is negligible
