# Unit System & Serving Scaling — Implementation Plan

## Context

The unit infrastructure is largely built (Unit, IngredientCategory, PreferredUnit tables all seeded and wired into DB), but none of it surfaces in the UI. The published recipe page uses only the legacy free-text `unit` string field; `unitId`, `unitRef`, `categoryId`, PreferredUnit rules, and serving scale are all stored but ignored. This plan closes all gaps systematically: from AI parsing (category assignment, alias coverage) through the publish pipeline (ingredient normalization) to the recipe display (canonical units, serving scaling).

---

## Gap Inventory

| # | Gap | Severity |
|---|---|---|
| G1 | AI schema has no category output → `categoryId` always null for new ingredients | High |
| G2 | Publish uses exact name match — `"basil"` ≠ `"fresh basil"` → duplicate Ingredient rows | Medium |
| G3 | Missing unit aliases (`tbsps`, `T`, `c`, `cc`, `dL`, etc.) | Low |
| G4 | `resolvedUnitId` locked after initial parse; draft edit won't re-resolve (deferred to editor) | Deferred |
| G5 | Recipe page loader ignores `unitId`/`unitRef` — shows legacy string only | High |
| G6 | PreferredUnit table fully seeded but zero code reads it | High |
| G7 | Serving scaling UI absent; `servings` stored but never displayed | High |
| G8 | `servings` parsed with `parseInt("8 portions")` → lossy | Low |

---

## Implementation Clusters

### Cluster 1 — AI category output + category resolution

**1a. Add `categoryRaw` to AI schema**
- File: `transcendence_app/src/lib/recipe/draftGenerator.schema.ts`
- Add `categoryRaw` as optional enum inside each ingredient object.
- Enum values (matches DB): `"Spice"`, `"Nut"`, `"Seafood"`, `"Fruit"`, `"Vegetables"`, `"Meat"`, `"Legume"`, `"Dairy"`, `"Carbs"`, `"Alcohol"`, `"Fat"`, `"Other"`
- File: `transcendence_app/src/llm/recipe_draft_prompt_v4.txt` — add brief instruction to classify each ingredient

**1b. Extend DraftIngredient type**
- File: `transcendence_app/src/lib/recipe/draftGenerator.types.ts`
- Add: `categoryRaw?: string | null`, `resolvedCategoryId?: number | null`

**1c. Category resolution post-parse**
- File: `transcendence_app/src/lib/recipe/draftGenerator.resolveUnit.ts`
- Add `buildCategoryLookup(categories)` → `Map<string, number>` (name → id, lowercase) — same pattern as `buildUnitLookup`
- Add `resolveDraftCategories(draft, categoryLookup)` → enriches each ingredient with `resolvedCategoryId`
- Call alongside existing `resolveDraftUnits` in `streamDraftFromText`

**1d. Store categoryId on publish**
- File: `transcendence_app/src/app/api/recipes/route.ts`
- On `ingredient.upsert`: if ingredient is new, set `categoryId: ing.resolvedCategoryId ?? null`
- Do NOT overwrite existing `categoryId` if ingredient already existed

---

### Cluster 2 — Ingredient name normalization

**2a. New utility: `normalizeIngredientName`**
- File: `transcendence_app/src/lib/recipe/normalizeIngredientName.ts`
- Strip common descriptive modifiers: `fresh`, `dried`, `chopped`, `minced`, `sliced`, `diced`, `finely`, `roughly`, `large`, `small`, `medium`, `whole`, `raw`, `cooked`, `frozen`, `canned`, `organic`
- Lowercase, trim, collapse whitespace

**2b. Apply in publish pipeline**
- File: `transcendence_app/src/app/api/recipes/route.ts`
- Lookup order: exact match (`nameRaw`) → case-insensitive normalized match → create with original name

---

### Cluster 3 — Unit alias expansion

- File: `transcendence_app/prisma/seeds/units.mjs`
- Add missing aliases (keep in seed so they're in DB and queryable):
  - `tbsp` → `"tbsps"`, `"T"`, `"Tbsp"`
  - `tsp` → `"tsps"`, `"t"`
  - `cup` → `"c"`, `"C"`
  - `ml` → `"cc"`, `"mL"`
  - Add `dl` / `dL` as a new VOLUME unit (100 ml, toBase: 100)

---

### Cluster 4 — Load unit data in recipe page

**4a. Extend loader queries**
- File: `transcendence_app/src/app/(app)/recipe/[id]/loader.ts`
- `getIngredients`: add `unitId`, `unitRef: { select: { id, symbol, name, dimension, toBase } }`
- Recipe query: add `servings`
- Add `getPreferredUnits()`: `prisma.preferredUnit.findMany({ include: { unit: true }, orderBy: { position: 'asc' } })`

**4b. Extend types**
- File: `transcendence_app/src/app/(app)/recipe/[id]/types.ts`
- Add `unitRef: { id: number; symbol: string; name: string; dimension: string; toBase: number | null } | null` to ingredient type
- Add `servings: number | null` to `RecipePageData`

**4c. Update ingredient display**
- File: `transcendence_app/src/app/(app)/recipe/[id]/components.tsx`
- Prefer `unitRef.symbol` over legacy `unit` string: `i.unitRef?.symbol ?? i.unit ?? ""`

---

### Cluster 5 — Preferred unit display formatting

**5a. New utility: `formatIngredientQuantity`**
- File: `transcendence_app/src/lib/recipe/formatIngredientQuantity.ts`
- Signature: `formatIngredientQuantity(quantity: number, unitRef: Unit | null, preferredUnits: PreferredUnit[], scaleFactor?: number): { displayQty: string; displayUnit: string }`
- Logic:
  1. Apply `scaleFactor` (default 1)
  2. If `unitRef` is null or `toBase` is null (COUNT/UNSTRUCTURED): return raw scaled quantity + symbol
  3. Convert to base units: `baseQty = quantity * unitRef.toBase * scaleFactor`
  4. Find first matching PreferredUnit for `unitRef.dimension` (position ASC, check thresholds)
  5. Convert back: `displayQty = baseQty / preferredUnit.unit.toBase`
  6. Format: up to 2 decimal places, trim trailing zeros

**5b. Wire into components**
- Pass `preferredUnits` to `RecipeIngredients`
- Call `formatIngredientQuantity` per row

---

### Cluster 6 — Serving scaling UI

**6a. New client component: `ServingScaler`**
- File: `transcendence_app/src/app/(app)/recipe/[id]/ServingScaler.tsx`
- Props: `originalServings: number | null`
- State: `currentServings: number` (default = `originalServings ?? 4`, min 1)
- UI: `−` and `+` buttons with serving count between them
- Emits `scaleFactor = currentServings / originalServings` to parent

**6b. Apply scale in ingredient display**
- Wire `scaleFactor` from `ServingScaler` → `RecipeIngredients` → `formatIngredientQuantity`

**6c. Improve servings parsing at publish**
- File: `transcendence_app/src/app/api/recipes/route.ts`
- Replace `parseInt(meta.servings)` with `/^(\d+)/` regex to extract leading number
- Alternatively: add `servingsCount: number | null` as a numeric field to the AI schema (cleaner)

---

## Execution Order

1. Cluster 1 — AI category output (testable at parse stage)
2. Cluster 2 — Ingredient normalization (publish pipeline only)
3. Cluster 3 — Alias expansion (seed change; needs re-seed)
4. Cluster 4 — Load unit data (unlocks 5 and 6)
5. Cluster 5 — Preferred unit formatting
6. Cluster 6 — Serving scaler UI

---

## Critical Files

| File | Change |
|---|---|
| `transcendence_app/src/lib/recipe/draftGenerator.schema.ts` | Add `categoryRaw` enum to ingredient schema |
| `transcendence_app/src/llm/recipe_draft_prompt_v4.txt` | Add categorization instruction |
| `transcendence_app/src/lib/recipe/draftGenerator.types.ts` | Add `categoryRaw`, `resolvedCategoryId` to DraftIngredient |
| `transcendence_app/src/lib/recipe/draftGenerator.resolveUnit.ts` | Add category lookup + resolution |
| `transcendence_app/src/lib/recipe/draftGenerator.ts` | Wire category resolution into stream pipeline |
| `transcendence_app/src/lib/recipe/normalizeIngredientName.ts` | **New** — ingredient name normalizer |
| `transcendence_app/src/lib/recipe/formatIngredientQuantity.ts` | **New** — quantity + preferred unit formatter |
| `transcendence_app/src/app/api/recipes/route.ts` | Set categoryId on ingredient create; use normalizer; fix servings parse |
| `transcendence_app/src/app/(app)/recipe/[id]/loader.ts` | Load unitRef, servings, preferredUnits |
| `transcendence_app/src/app/(app)/recipe/[id]/types.ts` | Extend with unitRef, servings |
| `transcendence_app/src/app/(app)/recipe/[id]/components.tsx` | Use unitRef.symbol, call formatter, accept scaleFactor |
| `transcendence_app/src/app/(app)/recipe/[id]/ServingScaler.tsx` | **New** — serving scale UI |
| `transcendence_app/prisma/seeds/units.mjs` | Add missing unit aliases |

## Verification

- Parse `"2 tbsp fresh basil, finely chopped"` → draft has `categoryRaw: "Spice"`, `resolvedCategoryId` set
- Publish → `Ingredient` row has correct `categoryId`; normalized name `"basil"` matches existing row
- Recipe page → unit shows `tbsp` (canonical symbol), not raw string
- Scale to 2× → `2 tbsp` → `4 tbsp`; `30 ml` → `2 tbsp` (preferred unit conversion)
- VOLUME thresholds: `5 ml` → `1 tsp`, `30 ml` → `2 tbsp`, `250 ml` → `250 ml`, `1200 ml` → `1.2 l`
- WEIGHT thresholds: `800 g` → `800 g`, `1500 g` → `1.5 kg`
