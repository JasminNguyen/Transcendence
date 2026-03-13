# Draft Editor — Implementation Plan

**Status:** DEFERRED (2026-03-11) — MVP going straight to publish from read-only viewer; revisit after publish flow is validated
**Depends on:** unit resolution ✓, `GET /api/drafts/:id` (missing), `POST /api/recipes` publish flow (missing)

---

## Goal

Turn the current read-only draft viewer at `/recipeInput/drafts/[id]` into a fully editable draft editor that lets the user confirm, adjust, and publish a recipe.

---

## What Needs to Be Built

### 1. `GET /api/drafts/[id]` — new route

File: `src/app/api/drafts/[id]/route.ts`

- `findUnique` on `RecipeDraft` with `include: { rawInput: true }`
- Returns the same shape currently fetched server-side in the page — makes the draft reachable from the client for saves/updates
- Needed so the editor client component can re-fetch on retry redirect

### 2. `PATCH /api/drafts/[id]` — save edited draft (optional persistence)

File: same file as GET

- Body: `{ draft: DraftRecipe }` — the full edited draft JSON
- Overwrites `recipeDraft.draft`, recalculates `confidence`
- Returns updated draft record
- **Why PATCH not just publish**: lets the user save-in-progress before committing. Also lets us avoid losing edits if publish fails.
- Could be skipped for MVP if we go straight to publish. Decision: **include it** — it's a single `prisma.recipeDraft.update` call.

### 3. `POST /api/recipes` — publish from draft

File: `src/app/api/recipes/route.ts` (add POST handler)

Body: `{ draftId: string }`

Pipeline:
1. Fetch draft by `draftId`, read `draft` JSON
2. Upsert each `Ingredient` by name (or look up existing)
3. Create `Recipe` with `name`, `servings`, `desc`
4. Create `RecipeIngredient` rows: `quantity`, `unit` (legacy String?), `unitId` (FK from `resolvedUnitId`)
5. Return `{ recipeId }`

**Ingredient upsert:** `prisma.ingredient.upsert({ where: { name }, create: { name }, update: {} })` — keeps it simple. No category inference at this stage.

### 4. Draft page refactor: server → mixed

Current page is a pure server component. The editor needs client-side state.

**Split:**
- `page.tsx` stays a server component — fetches draft from DB, passes serialized data as props
- New `DraftEditor.tsx` — `"use client"` component, receives initial draft data, owns all edit state

### 5. `DraftEditor.tsx` — editable fields

State: `useState<DraftRecipe>(initialDraft)` — one state object for the whole draft.

**Editable fields:**
- `meta.title` — inline text input (replaces `<h1>`)
- `meta.servings` — inline text input (small, next to title)
- `meta.time` — inline text input
- `ingredients[]` — each row editable: `quantityRaw`, `unitRaw`, `nameRaw`, `noteRaw`
  - add row (append blank ingredient)
  - remove row (delete button per row)
- `steps[]` — each step editable textarea
  - add step (append)
  - remove step (delete button per step)

**Non-editable / display only:**
- `parseStatus`, `confidence` badges (shown but not user-editable)
- `issues[]` — shown as-is, not editable
- Source text drawer — read-only

### 6. Action buttons

- **Save draft** → `PATCH /api/drafts/[id]` with current editor state — shows success/error toast
- **Publish recipe** → `POST /api/recipes` with `{ draftId }` → on success, redirect to `/recipes/[newId]` (or home)
- **Retry AI parse** — existing `RetryDraftButton`, keep as-is

---

## Data Flow

```
page.tsx (server)
  └─ prisma.recipeDraft.findUnique()
  └─ passes { draftRecord, rawInput } as props
      └─ DraftEditor.tsx (client)
            └─ useState(initialDraft)
            └─ PATCH /api/drafts/[id]   ← save
            └─ POST /api/recipes         ← publish
```

---

## File Checklist

| File | Action |
|---|---|
| `src/app/api/drafts/[id]/route.ts` | Create — GET + PATCH handlers |
| `src/app/api/recipes/route.ts` | Add POST handler |
| `src/app/(app)/recipeInput/drafts/[id]/page.tsx` | Refactor: fetch → pass props to DraftEditor |
| `src/app/(app)/recipeInput/drafts/[id]/DraftEditor.tsx` | Create — main client editor component |
| `src/app/(app)/recipeInput/drafts/[id]/RetryDraftButton.tsx` | Keep as-is |

---

## Type Shape for Editor State

Use `DraftRecipe` from `draftGenerator.types.ts` as the state shape — it already has all the fields. No new types needed.

For the `PATCH` body and `POST /api/recipes` body, define inline Zod schemas in the route files.

---

## Implementation Order

1. `GET /api/drafts/[id]` — trivial, unblocks client fetching
2. `PATCH /api/drafts/[id]` — draft persistence
3. `DraftEditor.tsx` — editable UI, wired to PATCH
4. `POST /api/recipes` publish handler
5. Wire publish button in DraftEditor → redirect on success
6. Update `page.tsx` to pass data to DraftEditor

---

## Decisions / Tradeoffs

| Question | Decision |
|---|---|
| Server component or client component for page? | Mixed: server fetches, client owns edit state |
| Save as separate step or publish-only? | Save + publish (PATCH + POST) — prevents edit loss |
| Ingredient category on publish? | Skip — upsert by name only, categoryId left null |
| Validation on publish? | Require non-empty title, at least 1 ingredient |
| Redirect after publish? | `/recipes/[id]` if that page exists, else `/` |
| Form library? | None — plain `useState` is enough for this shape |

---

## Out of Scope (for this iteration)

- Serving scaling UI
- Unit conversion on edit
- Drag-to-reorder ingredients/steps
- Image upload
- Auth-gating (handled elsewhere)
