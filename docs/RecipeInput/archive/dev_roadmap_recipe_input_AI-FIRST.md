# Recipe Input (Pasted Text) — Development Roadmap (Next.js + Prisma + Postgres) — **AI-first MVP**

## Goal & Scope (MVP)
- **Input**: pasted text only
- **Output**: an **AI-generated structured RecipeDraft** shown in an editor UI
- **Publish**: user confirms/edits draft → saved as **final Recipe**
- **Future-ready**: later add **PDF/OCR** and **URL import** by converting them into the same **raw text** input and reusing the same AI pipeline + validation

---

## Core Architecture Decisions
### **AI-first backbone (MVP)**
- Use an **LLM extraction step** as the default:
  - fastest path to "usable draft editor"
  - handles messy real-world recipe formats better early on
- Guard rails are non-negotiable:
  - **strict schema output**
  - **server-side validation**
  - **no invention**: missing info becomes `null` + **issues[]**
  - **never auto-publish** without user confirmation

### Deterministic parsing later (optional)
- Deterministic parsing becomes a **later optimization** for:
  - cheaper processing
  - better unit/quantity normalization
  - higher consistency
- The deterministic pipeline can be introduced as:
  - a fallback when LLM fails
  - or a post-processor to normalize AI output

### Store 3 representations (always)
1) **Raw input** (exact paste, unchanged)
2) **Draft** (machine structured, editable)
3) **Final recipe** (user-confirmed)

---

## Data Model (Prisma) — current state

### `RawInput` ✓ implemented
- `id`, `sourceType` (PASTE/OCR/URL), `rawText`, `cleanedText`, `hash` (sha256 dedupe), `createdAt`, `createdById`

### `RecipeDraft` ✓ implemented
- `id`, `rawInputId` (FK), `draft` (Json), `confidence`, `issues` (Json)
- LLM metadata: `model`, `promptVersion`, `providerResponseMeta`
- `createdAt`, `updatedAt`

### `Recipe` (final) — exists; `POST /api/recipes` publish handler not yet implemented
- `id`, `name`, `author`, `desc`, `descShort`, `ingredientsRaw`, `ingredients` (relational), `servings`, `imageCount`, `dietaries`

### Unit system ✓ implemented (2026-03-09)
- **`Unit`** — 24 units across WEIGHT / VOLUME / COUNT / UNSTRUCTURED; `toBase` multiplier + `aliases[]`
- **`PreferredUnit`** — threshold rules per dimension (e.g. VOLUME: tsp<15ml → tbsp<60ml → ml<1000ml → l)
- **`IngredientCategory`** — 12 categories with `preferredDimension`; `Ingredient.categoryId` FK back-filled
- **`RecipeIngredient.unitId`** FK added alongside legacy `unit String?`

---

## AI Pipeline Design — implemented

### Adapter
- `pasteTextAdapter` implicit in `POST /api/drafts` — creates `RawInput`

### Pass A: Preprocess ✓
- `preprocessRawRecipe(rawText)` → `cleanedText`
- normalizes newlines, whitespace, unicode fractions (½ → 1/2), bullets

### Pass B: LLM Extract ✓
- `generateDraftFromText(cleanedText)` in `src/lib/recipe/draftGenerator.ts`
- single LLM call → strict JSON `DraftRecipe` shape
- rules enforced in prompt: don't invent, keep `originalLine`, PARSED/RAW/AMBIGUOUS status

### Pass C: Validate + Repair + Fallback ✓
- Zod validation of LLM output
- 1× repair attempt if invalid
- Fallback draft on repeated failure: `title="Untitled recipe"`, `steps=[cleanedText]`, issue `SCHEMA_INVALID_FALLBACK`

### Pass D: Score + Issues ✓
- `overallConfidence` computed from per-ingredient confidence
- `issues[]` with code/message/severity
- always returns a draft, never throws

---

## DraftRecipe JSON Shape — implemented
- `meta`: `{ title?, servings?, time? }`
- `ingredients[]`: `{ originalLine, quantityRaw?, unitRaw?, nameRaw?, noteRaw?, parseStatus, confidence? }`
- `steps[]`: `{ text, confidence? }`
- `issues[]`: `{ code, message, severity }`
- `confidence`: number (0..1)

---

## API Surface

### `POST /api/drafts` ✓ implemented
- Body: `{ rawText, sourceType?, createdById? }`
- Deduplicates by sha256 hash — reuses existing draft for same `promptVersion`
- Returns `{ rawInput, draft, reused? }`

### `GET /api/drafts/:id` ✓ implemented (inline in drafts route)
### `PATCH /api/drafts/:id` ✓ implemented (unused until editor is built)
### `POST /api/recipes` — handler missing (GET only exists); publish flow not yet wired

---

## UI Pages

### Paste page ✓ implemented
- `/recipeInput` — textarea + "Structure recipe" → calls `POST /api/drafts` → redirects to `/drafts/:id`

### Draft viewer page ✓ implemented (read-only)
- `/recipeInput/drafts/[id]`
- Shows: title, servings, time, ingredients (with parseStatus + confidence badges), steps, issues, source text drawer
- **Not yet**: editing, save-as-draft, publish to final Recipe

---

## Dedupe / Idempotency ✓ implemented
- `sha256(cleanedText)` stored on `RawInput`
- If same hash + same `promptVersion` exists → returns existing draft
- If same hash but different `promptVersion` → creates new draft against existing `RawInput`

---

## Fixtures + Regression Workflow — not yet started
- Create `/fixtures` folder with 10+ pasted recipe inputs
- Store expected minimums per fixture (non-empty title, ingredient count, steps count)
- Script to run pipeline over all fixtures, print confidence + issues + parse rates
- Track `promptVersion` — rerun on every prompt/schema change

---

## Implementation Progress

### Phase 1 — "Paste → AI draft exists" ✓ DONE
- Prisma models: `RawInput`, `RecipeDraft`
- `POST /api/drafts`: preprocess → LLM → Zod → repair → fallback → store
- Draft viewer page (basic, read-only)
- Dedupe by hash

### Phase 2 — "Make AI output reliable + publish flow working" 🔄 IN PROGRESS
- Unit system with conversion + preferred display rules ✓
- IngredientCategory with preferredDimension ✓
- `GET /api/drafts/:id` ✓
- `PATCH /api/drafts/:id` ✓ (wired, available for editor when deferred)
- `POST /api/recipes` handler — **TODO** (GET exists, POST missing) → `docs/RecipeInput/FurtherImplementation/publish_flow_implementation_plan.md`
- Publish button on draft viewer page (no editor — straight to publish) — **TODO** → same plan
- Client-side retry on API failure ✓
- unitRaw → unitId resolution in draftGenerator: **TODO**
- Draft editor UI (editable fields, save-draft, add/remove rows): **DEFERRED** → `docs/RecipeInput/FurtherImplementation/editor_implementation_plan.md`

### Phase 3 — "Harden + cost controls + OCR/URL foundations" — not started
- Fixtures + regression suite
- Robust preprocessing improvements
- Serving scaling UI
- Optional: deterministic post-processing (normalize units/fractions)
- OCR / URL adapters

---

## Definition of Done (MVP)
- Pasted text always creates a DraftRecipe (never crashes) ✓
- Draft can be published directly to a final Recipe from the viewer (no editor required for MVP) — publish button pending
- Draft is **editable** before publish — deferred (see `editor_implementation_plan.md`)
- Raw source is always preserved and viewable ✓
- Uncertainty is explicit (issues + confidence) ✓
- LLM output is schema-validated; invalid output repairs/falls back safely ✓
- Pipeline is modular so OCR/URL can be added later by new adapters that emit raw text ✓
