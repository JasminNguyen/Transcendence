# Cluster A — Hardening & Ops: Implementation Plan

**Status:** PLANNED (2026-03-25)
**Covers:** All Cluster A items except the fixture suite (→ `fixture_suite_plan.md`)

---

## Item 1 — Fix Retry Route

**Problem:** `POST /api/drafts/[id]/retry` calls `generateDraftFromText` (blocking, non-streaming). Initial generation uses a streaming SSE path. They are misaligned: retry blocks the server for the full AI call duration, gives no progressive feedback, and skips the GENERATING intermediate state.

**Target state:** Retry creates a new GENERATING draft and returns immediately. The client redirects to the new draft page, which streams generation exactly like the initial flow.

---

### What changes

#### `src/app/api/drafts/[id]/retry/route.ts`

**Remove:**
- The entire `generateDraftFromText` call and result handling
- The `buildUnitLookup` / `resolveDraftUnits` calls (now handled inside `generate` route)
- The `Prisma`, `buildUnitLookup`, `resolveDraftUnits`, `generateDraftFromText`, `PROMPT_VERSION` imports

**Add:**
- Import `DraftStatus` from `@prisma/client`
- Import `PROMPT_VERSION` from `draftGenerator` (still needed to set on new draft)

**New handler body:**
```ts
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await checkUserLoggedIn();

  const existing = await prisma.recipeDraft.findUnique({
    where: { id },
    include: { rawInput: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }
  if (existing.rawInput.createdById !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const newDraft = await prisma.recipeDraft.create({
    data: {
      rawInputId: existing.rawInputId,
      draft: Prisma.JsonNull,
      status: DraftStatus.GENERATING,
      model: "pending",
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {},
    },
    select: { id: true },
  });

  return NextResponse.json({ draftId: newDraft.id }, { status: 201 });
}
```

Note: response shape changes from `{ draft: { id } }` → `{ draftId }`. This must be aligned with the client.

---

#### `src/app/(app)/recipeInput/drafts/[id]/RetryDraftButton.tsx`

Current line reading the response:
```ts
const newId = data?.draft?.id;
```

Change to:
```ts
const newId = data?.draftId;
```

That's the only client change needed. The redirect `router.push(/recipeInput/drafts/${newId})` already works — the DraftView on the new page will auto-start the SSE stream since the draft starts in GENERATING state.

---

### After this fix

`generateDraftFromText` (the blocking non-streaming version) may have no remaining callers outside tests. Check with:
```bash
grep -rn "generateDraftFromText" transcendence_app/src/
```
If unused, remove the export but keep `streamDraftFromText`. If it's still used in tests, keep it.

---

## Item 2 — Rate Limiting AI Requests Per User Per Day

**Goal:** Prevent one user from draining the OpenAI budget. Soft limit, configurable via env var.

**Where to enforce:** `POST /api/drafts/prepare` — the only entry point that triggers AI generation. Check happens after dedup (reused drafts don't count against the limit) and before creating any rows.

---

### Implementation

Add to `src/app/api/drafts/prepare/route.ts`, after the dedup check and before `rawInput` creation:

```ts
const DAILY_LIMIT = Number(process.env.AI_REQUESTS_PER_USER_PER_DAY ?? "10");

const startOfDay = new Date();
startOfDay.setHours(0, 0, 0, 0);

const todayCount = await prisma.recipeDraft.count({
  where: {
    rawInput: { createdById: user.id },
    createdAt: { gte: startOfDay },
    status: { not: DraftStatus.FAILED },
  },
});

if (todayCount >= DAILY_LIMIT) {
  const resetAt = new Date(startOfDay);
  resetAt.setDate(resetAt.getDate() + 1);
  return NextResponse.json(
    {
      error: "Daily AI request limit reached",
      limit: DAILY_LIMIT,
      resetAt: resetAt.toISOString(),
    },
    { status: 429 }
  );
}
```

Add `DraftStatus` to the existing `@prisma/client` import.

---

### Env var

Add to `transcendence_app/.env`:
```
AI_REQUESTS_PER_USER_PER_DAY=10
```

---

### Client handling

The recipe input form (`/recipeInput/page.tsx` → `RecipeInputForm.tsx` or equivalent) already handles API errors from `/api/drafts/prepare`. A 429 response should display a user-facing message. Locate the error handler and add a case for status 429:

```ts
if (res.status === 429) {
  const data = await res.json();
  setError(`Daily limit reached (${data.limit} recipes/day). Resets at midnight.`);
  return;
}
```

---

### Notes

- The count excludes FAILED drafts (failed attempts don't waste user quota)
- `startOfDay` is server-local midnight — acceptable for MVP; no timezone magic needed
- No schema change required — `RecipeDraft.createdAt` already exists
- The dedup check runs first: identical re-submissions return the cached draftId and don't hit the rate limit check at all

---

### Reparse-with-AI exception

- [ ] Add reparse-with-AI flow: if a COMPLETE draft exists with no error-level issues, the user can trigger a new AI parse of the same raw input without it counting against the daily limit.
  - Rationale: reparse is not a new submission — same raw input, user just wants a second attempt after reviewing the draft.
  - Implementation: in `POST /api/drafts/prepare`, after the dedup check, if an existing COMPLETE draft is found for the same hash, skip the rate limit check and create a new GENERATING draft from the same `rawInputId`.
  - Alternative: add a dedicated `POST /api/drafts/[id]/reparse` endpoint (similar to retry but explicitly for limit-exempt re-generation on complete drafts).
  - Decision needed: should reparse still be limited (just more generously), or fully exempt? Default: exempt once per complete draft.

---

## Item 3 — Drop Legacy Columns

**Columns to drop:**
- `Ingredient.category String?` — free-text category; replaced by `Ingredient.categoryId` FK to `IngredientCategory`
- `RecipeIngredient.unit String?` — free-text unit; replaced by `RecipeIngredient.unitId` FK to `Unit`

**Prerequisite:** Confirm FK columns are populated for all existing rows (no null `categoryId` / `unitId` for rows that should have a value). For seeded data, check manually or add a migration guard.

---

### Step 1 — Audit usages

Run before touching any files:

```bash
# Who reads Ingredient.category (the String? field)?
grep -rn "\.category\b" transcendence_app/src/
grep -rn "select.*category\b" transcendence_app/src/

# Who writes it?
grep -rn "category:" transcendence_app/prisma/seeds/

# Who reads RecipeIngredient.unit (the String? field)?
grep -rn "\.unit\b" transcendence_app/src/
grep -rn "unit:" transcendence_app/src/app/api/recipes/route.ts
```

**Known writes (as of 2026-03-25):**

| File | Write | Action |
|---|---|---|
| `prisma/seeds/ingredients.mjs:18` | `category: ing.category \|\| null` | Remove field from upsert |
| `prisma/seeds/helpers/helperRecipes.mjs:15` | `category: i.ingredient.category \|\| null` | Remove field from upsert |
| `prisma/seeds/srcs/recipes.json` | `"category": "..."` on each ingredient | Leave as-is — these are source data, the seed script just stops reading the field |
| `src/app/api/recipes/route.ts:88` | `unit: ing.unitRaw ?? null` | Remove from `recipeIngredient.create` data |

---

### Step 2 — Remove from schema

In `transcendence_app/prisma/schema.prisma`:

```diff
 model Ingredient {
   id         Int                  @id @default(autoincrement())
   name       String               @unique
-  category   String?              // legacy free-text; kept for compat — drop after categoryId is stable
   categoryId Int?
   categoryRef IngredientCategory? @relation(fields: [categoryId], references: [id], onDelete: SetNull)
   recipes RecipeIngredient[]
 }

 model RecipeIngredient {
   ...
   quantity Decimal? @db.Decimal(10, 3)
-  unit     String?  // legacy free-text; kept for downstream compat — drop after unitId is stable
   unitId   Int?
   unitRef  Unit?    @relation(fields: [unitId], references: [id], onDelete: SetNull)
   ...
 }
```

---

### Step 3 — Remove from seed files

`prisma/seeds/ingredients.mjs` — remove `category:` from the upsert `data`:
```js
// before
data: { name: ing.name, category: ing.category || null, categoryId: ... }
// after
data: { name: ing.name, categoryId: ... }
```

`prisma/seeds/helpers/helperRecipes.mjs` — same: remove `category:` from the ingredient upsert data.

---

### Step 4 — Remove from API route

`src/app/api/recipes/route.ts` line 88 — remove the `unit:` field from the `recipeIngredient.create` data object.

---

### Step 5 — Migrate

```bash
cd transcendence_app
pnpm prisma migrate dev --name drop_legacy_columns
pnpm prisma generate
```

TypeScript will error on any remaining references to the dropped fields — fix each.

---

### Step 6 — Verify

```bash
make dev-run
# Run full flow: paste recipe → generate → publish → view recipe detail
# Check seed data looks correct: pnpm prisma studio
```

---

## Item 4 — PR-Ready Pass

A focused code quality pass across the draft pipeline files. **Do not refactor for its own sake.** Fix only what is clearly wrong or will confuse a reviewer.

---

### Files to review (in order)

1. `src/lib/recipe/draftGenerator.ts`
2. `src/lib/recipe/draftGenerator.heuristicDraft.ts`
3. `src/lib/recipe/draftGenerator.resolveUnit.ts`
4. `src/lib/recipe/preprocess.ts`
5. `src/lib/recipe/draftGenerator.schema.ts`
6. `src/lib/recipe/draftGenerator.constants.ts`
7. `src/app/api/drafts/prepare/route.ts`
8. `src/app/api/drafts/[id]/generate/route.ts`
9. `src/app/api/drafts/[id]/retry/route.ts`
10. `src/app/api/drafts/[id]/route.ts`
11. `src/app/api/drafts/route.ts`
12. `src/app/api/recipes/route.ts`

---

### Checklist

**Types:**
- [ ] `draftGenerator.ts`: `getOutputText(payload: any)` — replace `any` with `unknown` and use type narrowing instead of direct property access
- [ ] `draftGenerator.ts`: check `isDraftRecipe` function — make sure it catches all invalid shapes; doesn't need to be exhaustive but shouldn't silently accept nulls

**Dead code:**
- [ ] Remove `transcendence_app/src/app/api/drafts/stream/route.ts` — old SSE route, superseded by `/api/drafts/[id]/generate`. Verify no client code still fetches `/api/drafts/stream` before deleting. Check with: `grep -rn "drafts/stream" transcendence_app/src/`
- [ ] After retry route fix: check if `generateDraftFromText` (blocking version) is still exported and used. If not, remove the export.

**Non-obvious logic — add comments:**
- [ ] `draftGenerator.ts`: the `_result` underscore on the complete event type — explain why (`DraftStreamEvent` type doesn't carry the result; it's attached as a private field on the internal event object, not forwarded to the client)
- [ ] `prepare/route.ts`: SHA-256 dedup block — add a one-liner explaining why we dedup on cleaned text rather than raw text (normalize away formatting differences)
- [ ] `generate/route.ts`: `already_complete` SSE event — add comment that this handles the case where the client reconnects after generation finished

**Naming consistency:**
- [ ] Response shape from prepare: `{ draftId }` — confirm all routes returning a draft id use `draftId` (not `id` or `draft.id`) after the retry fix
- [ ] `draftResult` vs `result` — `generate/route.ts` uses `draftResult`; `retry/route.ts` (old) used `draftResult`. After retry rewrite, confirm naming is aligned.

**Auth pattern:**
- [ ] Retry route uses `checkUserLoggedIn()` (redirects on unauthenticated). All other API routes use `getAuthenticatedUser()` (returns null). API routes should use `getAuthenticatedUser` — fix retry route to match.

**Error response shapes:**
- [ ] All API routes should return `{ error: string }` — scan for any that return different shapes (e.g. `{ message }` or raw error objects)

**Imports:**
- [ ] Remove unused imports after retry route rewrite (`generateDraftFromText`, `buildUnitLookup`, `resolveDraftUnits` if no longer imported)

**Heuristic necessity:**
- [ ] Assess whether the heuristic fallback (`draftGenerator.heuristicDraft.ts`) is still needed. Check: when does `streamDraftFromText` fall back to heuristics? Is it reachable in practice (e.g. when `OPENAI_API_KEY` is unset, or on parse failure)? If the AI path is reliable and the fallback path has known quality issues, consider removing it and failing cleanly instead. Document the decision either way.

---

### DRY Audit

Scan the following files for duplicated logic, copy-pasted blocks, or parallel implementations that should share code:

1. `src/lib/recipe/draftGenerator.ts`
2. `src/lib/recipe/draftGenerator.heuristicDraft.ts`
3. `src/lib/recipe/draftGenerator.resolveUnit.ts`
4. `src/lib/recipe/preprocess.ts`
5. `src/lib/recipe/draftGenerator.schema.ts`
6. `src/lib/recipe/draftGenerator.constants.ts`
7. `src/app/api/drafts/prepare/route.ts`
8. `src/app/api/drafts/[id]/generate/route.ts`
9. `src/app/api/drafts/[id]/retry/route.ts`
10. `src/app/api/drafts/[id]/route.ts`
11. `src/app/api/drafts/route.ts`
12. `src/app/api/recipes/route.ts`

**Known candidates to check:**

- [ ] Auth + ownership check pattern — `getAuthenticatedUser()` + draft fetch + `createdById !== user.id` check appears in multiple routes. Extract to a shared `getDraftForUser(id, userId)` helper if repeated 3+ times.
- [ ] `buildUnitLookup` / `resolveDraftUnits` — are they called in multiple places? After the retry rewrite they should only be in `generate/route.ts`. Confirm and remove any duplicate invocations.
- [ ] Draft status transition logic — GENERATING → COMPLETE / FAILED. Does it appear in both `generate/route.ts` and `retry/route.ts`? Consolidate if so.
- [ ] Error response construction — `NextResponse.json({ error: "..." }, { status: N })` — check for inconsistency in shape (`error` vs `message`), not necessarily duplication to eliminate.
- [ ] `preprocess.ts` normalization steps — are any of the regex transforms also defined in `draftGenerator.constants.ts`? One file should own them.

---

### Out of scope for this pass

- Refactoring the heuristic parser's internal logic (unless flagged in the heuristic necessity check above)
- Changing the streaming protocol
- Adding new features or improving error messages beyond what's obviously wrong
