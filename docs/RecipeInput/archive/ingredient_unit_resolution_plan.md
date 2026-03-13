# Ingredient & Unit Resolution Plan

> Context: LLM draft produces free-text `nameRaw` and `unitRaw` per ingredient.
> Goal: resolve these to `ingredientId` and `unitId` without embedding the full DB into the prompt.

---

## Problem

The LLM output has no knowledge of our DB. It returns raw strings:
```json
{ "nameRaw": "chicken broth", "unitRaw": "cups", "quantityRaw": "2" }
```
We need to map these to structured DB rows — but the tables may have hundreds of entries and we don't want to pass them to the LLM.

---

## Solution: Split by open/closed set

| Field | Set type | Strategy | When |
|---|---|---|---|
| `unitRaw` → `unitId` | Closed (24 units, stable) | Deterministic alias lookup | At draft generation time |
| `nameRaw` → `ingredientId` | Open (grows with recipes) | Exact match or create-new | At publish time |
| `quantityRaw` → `quantity` | — | Parse string to Decimal | At publish time |

---

## Part 1 — Unit resolution (deterministic, at draft time)

### Where: `src/lib/recipe/draftGenerator.ts` (post-LLM step)

### How

1. Load all `Unit` rows from DB once per request (or cache)
2. Build a lookup map from every accepted string form → `unitId`:
   - `unit.symbol` (e.g. `"g"`)
   - `unit.name` (e.g. `"gram"`)
   - every entry in `unit.aliases[]` (e.g. `"grams"`, `"gr"`)
3. Normalize `unitRaw` before lookup: lowercase, trim, collapse whitespace
4. Look up → return `unitId | null`
5. Augment each ingredient in the draft JSON with `resolvedUnitId: number | null`

### Draft JSON shape change (additive)

```ts
// Before
{ originalLine, quantityRaw, unitRaw, nameRaw, noteRaw, parseStatus, confidence }

// After
{ originalLine, quantityRaw, unitRaw, nameRaw, noteRaw, parseStatus, confidence, resolvedUnitId }
```

### New file: `src/lib/recipe/resolveUnit.ts`

```ts
export function buildUnitLookup(units: { id: number; symbol: string; name: string; aliases: string[] }[]) {
  const map = new Map<string, number>();
  for (const u of units) {
    map.set(u.symbol.toLowerCase(), u.id);
    map.set(u.name.toLowerCase(), u.id);
    for (const alias of u.aliases) {
      map.set(alias.toLowerCase().trim(), u.id);
    }
  }
  return map;
}

export function resolveUnitRaw(unitRaw: string | null | undefined, lookup: Map<string, number>): number | null {
  if (!unitRaw) return null;
  return lookup.get(unitRaw.toLowerCase().trim()) ?? null;
}
```

### In `draftGenerator.ts`

After LLM output is validated, before returning:
```ts
const units = await prisma.unit.findMany({ select: { id, symbol, name, aliases } });
const unitLookup = buildUnitLookup(units);

draft.ingredients = draft.ingredients.map(ing => ({
  ...ing,
  resolvedUnitId: resolveUnitRaw(ing.unitRaw, unitLookup),
}));
```

---

## Part 2 — Ingredient resolution (at publish time)

### Where: `POST /api/recipes` (draft → final Recipe handler)

### Why deferred

- Ingredient identity is confirmed by the user at publish anyway
- Silent fuzzy mismatches (e.g. "chicken breast" → "chicken") are worse than null
- Organic DB growth via create-if-not-found is safe and self-healing
- Avoids embedding the full ingredient list in the prompt or in fuzzy logic

### How

For each ingredient in the published draft:

1. Normalize `nameRaw`: lowercase, trim
2. Try `Ingredient.findFirst({ where: { name: { equals: normalized, mode: 'insensitive' } } })`
3. If found: use existing `ingredientId`
4. If not found: `Ingredient.create({ name: normalized })` — DB grows organically
5. Parse `quantityRaw` to `Decimal` (or null if unparseable)
6. Create `RecipeIngredient` row:
   ```ts
   {
     recipeId,
     ingredientId,
     unitId: ing.resolvedUnitId ?? null,
     unit: ing.unitRaw ?? null,        // legacy compat
     quantity: parsedQuantity ?? null,
     note: ing.noteRaw ?? null,
     position: idx,
   }
   ```

### Future (not now)

- Flag newly created ingredients in the publish UI for user review/merge
- Optional fuzzy dedup: after create, surface similar existing ingredients as "did you mean?"

---

## Execution order summary

```
POST /api/drafts
  └─ preprocessRawRecipe()
  └─ generateDraftFromText()
       └─ LLM call → DraftRecipe JSON
       └─ Zod validate + repair
       └─ [NEW] resolveUnitRaw() for each ingredient → adds resolvedUnitId
  └─ store RecipeDraft (draft JSON now includes resolvedUnitId)

POST /api/recipes (publish from draft)
  └─ for each ingredient:
       └─ match or create Ingredient (case-insensitive exact)
       └─ parse quantityRaw → Decimal
       └─ create RecipeIngredient { ingredientId, unitId, quantity, note, position }
  └─ create Recipe { name, servings, ... }
```

---

## Files to create / modify

| File | Action |
|---|---|
| `src/lib/recipe/resolveUnit.ts` | Create — `buildUnitLookup` + `resolveUnitRaw` |
| `src/lib/recipe/draftGenerator.ts` | Modify — load units, run resolution, augment draft |
| `src/app/api/recipes/route.ts` | Modify — wire publish flow from draft |
| `src/lib/recipe/publishDraft.ts` | Create (optional) — extract publish logic |
