# Recipe Input (Pasted Text) — Development Roadmap (Next.js + Prisma + Postgres)

## Goal & Scope (MVP)
- **Input**: pasted text only
- **Output**: a **structured DraftRecipe** shown in an editor UI
- **Publish**: user confirms/edits draft → saved as **final Recipe**
- **Future-ready**: later add **PDF/OCR** and **URL import** by converting them into the same **raw text** input and reusing the pipeline

---

## Core Architecture Decisions
### Deterministic-first backbone
- Use a **deterministic parsing pipeline** as the default:
  - predictable, testable, cheap, debuggable
  - “honest failure mode”: keep lines raw + show issues instead of inventing data

### Optional AI later (as a booster)
- Add AI only if needed (e.g. confidence is low).
- Keep it **narrow** (e.g. section split *or* ingredient-line parsing) and always **validate** results.
- Never auto-publish AI output without user confirmation.

### Store 3 representations (always)
1) **Raw input** (exact paste, unchanged)
2) **Draft** (machine structured, editable)
3) **Final recipe** (user-confirmed)

---

## Data Model (Prisma)
### 1) `RawInput`
- `id`
- `sourceType` (enum): `"PASTE"` now; later `"OCR"`, `"URL"`
- `rawText` (Text) — store the paste unchanged
- `hash` (optional) — sha256 of normalized raw text (dedupe)
- `createdAt`

### 2) `RecipeDraft`
- `id`
- `rawInputId` (FK)
- `draft` (Json) — **entire structured draft**
- `confidence` (Float)
- `issues` (Json) — array of warnings/notes
- `createdAt`, `updatedAt`

### 3) `Recipe` (final)
- `id`
- `title` (optional convenience column)
- `data` (Json) — final, user-confirmed content
- `createdAt`, `updatedAt`

> Speed lever: **store draft and final as JSON first**. Avoid early relational modeling for ingredients/steps.

---

## Pipeline Design (Composable Passes)
### Adapters (only one now)
- `pasteTextAdapter(rawText)` → creates `RawInput`

### Passes (compiler-style transforms)
#### A) Preprocess
- normalize newlines, whitespace
- normalize unicode fractions (½ → 1/2)
- normalize bullets / weird unicode
- output: `cleanedText`, `lines[]`

#### B) Segment into sections (high impact)
Goal: detect blocks:
- Title-ish header
- Ingredients block
- Steps block

Signals:
- headings (DE/EN): `Zutaten`, `Zubereitung`, `Ingredients`, `Instructions`, …
- bullet-heavy blocks
- numbered lists (`1. 2. 3.`)

Fallback:
- if no headings → infer likely ingredients from bullets; steps from numbering or paragraphs

Output:
- `sections[]` with `{ type, startLine, endLine, confidence }`
- optionally keep multiple candidates and pick best by scoring

#### C) Extract meta (cheap wins)
- title guess: first non-empty line or first line before headings
- optional servings/time: regex patterns (DE/EN)
Output:
- `meta` with confidence + (optional) source span info

#### D) Parse ingredients (partial parse is OK)
For each ingredient line:
- `quantityRaw` (supports `1`, `1/2`, `½`, `1-2`, `ca. 200`)
- `unitRaw` (lexicon: g, kg, ml, l, TL, EL, tsp, tbsp, Prise, …)
- `nameRaw`
- `noteRaw` (optional)
- always keep `originalLine` and a `parseStatus` (`PARSED` / `RAW`)

#### E) Parse steps
- if numbered list → split by numbering
- else split by blank lines / paragraph heuristics
Output: `steps[]` with text + confidence

#### F) Validate + score
Compute:
- found ingredients? found steps?
- ingredient parse rate
- step segmentation sanity

Output:
- `overallConfidence`
- `issues[]` (human-readable warnings)
- always return a draft; never throw

---

## DraftRecipe JSON Shape (suggested)
- `meta`: `{ title?, servings?, time? }`
- `ingredients`: array of:
  - `{ originalLine, quantityRaw?, unitRaw?, nameRaw?, noteRaw?, parseStatus, confidence? }`
- `steps`: array of:
  - `{ text, confidence? }`
- `groups` (optional): ingredient subheadings (“Sauce”, “Dough”)
- `issues`: array of `{ code, message, severity }`
- `confidence`: number (0..1)

---

## API Surface (Minimal)
### 1) `POST /api/drafts`
Body:
- `{ rawText: string }`

Server:
- create `RawInput`
- run `runPipeline(rawText)`
- create `RecipeDraft` (draft JSON + confidence + issues)
- return `{ draftId }` (or include draft)

### 2) `GET /api/drafts/:id`
- returns `{ rawText, draft, confidence, issues }`

### 3) `POST /api/recipes`
Body:
- `{ draftId: string, editedDraftJson: object }`

Server:
- validate with Zod
- store `Recipe` final record
- optional: mark draft as “published”

---

## UI Pages
### 1) Paste page
- textarea + “Structure recipe”
- calls `POST /api/drafts`
- redirects to `/drafts/:id`

### 2) Draft editor page
Driven by JSON:
- Title input
- Ingredients list editor (rows, add/remove/reorder)
- Steps list editor (add/remove/reorder)
- “Show source” drawer (rawText)
- show `issues[]` and highlight low-confidence lines
- buttons:
  - Save draft
  - Save recipe (final)

---

## Dedupe / Idempotency (Optional but cheap)
- Compute `sha256(normalizedRawText)`
- Store on `RawInput`
- If same hash already exists recently → reuse existing draft (optional)

---

## Fixtures + Regression Workflow (Critical for speed)
- Create a `/fixtures` folder with pasted recipes:
  - start with 10 → grow to 20–40
- Add a small script that:
  - runs pipeline on all fixtures
  - prints: confidence + top issues + parse rates
- Treat fixtures as regression tests:
  - pipeline must never throw
  - improvements must not break previously “good” parses

---

## 3-Week Schedule (≈60 hours)

### Week 1 (20h) — “Paste → Draft exists”
- Prisma models: `RawInput`, `RecipeDraft`
- `POST /api/drafts` runs pipeline + stores draft
- Pipeline skeleton: preprocess, basic segment, steps split, ingredients as raw lines
- UI: paste page + draft page (basic editor + show source)
- 10 fixtures

**Deliverable**: every paste produces a draft editor.

---

### Week 2 (20h) — “Deterministic parsing is good enough”
- Better segmentation:
  - DE/EN headings, bullet/number detection, fallback scoring
- Ingredient parsing v1:
  - fractions/ranges, unit lexicon, partial parsing
- Steps improvements:
  - numbered/prose handling
- Editor upgrades:
  - row-based list editing, reorder, optional subheadings
- Add final save (`Recipe`) + Zod validation
- Expand fixtures to 20–25 and add regression checks

**Deliverable**: most pasted recipes parse into usable ingredients + steps.

---

### Week 3 (20h) — “Harden + polish + optional AI”
- Confidence + issues UX:
  - highlight uncertain sections/lines
  - visible warnings (no silent wrongness)
- Robustness:
  - unicode bullets, wrapped lines, messy paste
- Regression suite:
  - ensure pipeline always returns draft + issues
- Optional AI fallback (only if confidence < threshold):
  - AI does **only** section split or ingredient line parsing
  - validate + mark output as AI-assisted

**Deliverable**: stable MVP + strong foundation for OCR/URL adapters.

---

## Stack Change?
- **No change needed**. Next.js + Prisma + Postgres is fine.
- Speed comes from:
  - drafts stored as JSON
  - modular pipeline passes
  - fixtures-driven iteration
  - clear confidence/issues UX

---

## Definition of Done (MVP)
- Pasted text always creates a DraftRecipe (never crashes)
- Draft is editable and can be saved as a final Recipe
- Raw source is always preserved and viewable
- Uncertainty is explicit (issues + confidence)
- Pipeline is modular so OCR/URL can be added later by new adapters that emit raw text
