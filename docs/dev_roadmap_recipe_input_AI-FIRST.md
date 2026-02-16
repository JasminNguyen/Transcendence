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
  - fastest path to “usable draft editor”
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

## Data Model (Prisma)
### 1) `RawInput`
- `id`
- `sourceType` (enum): `"PASTE"` now; later `"OCR"`, `"URL"`
- `rawText` (Text) — store the paste unchanged
- `cleanedText` (Text, optional) — preprocessed text used for LLM (useful for reproducibility/debug)
- `hash` (optional) — sha256 of normalized text (dedupe)
- `createdAt`

### 2) `RecipeDraft`
- `id`
- `rawInputId` (FK)
- `draft` (Json) — **entire structured draft**
- `confidence` (Float)
- `issues` (Json) — array of warnings/notes
- **LLM metadata (critical for regression)**
  - `model` (String) — e.g. provider/model id
  - `promptVersion` (String or Int) — version your prompt/schema pair
  - `providerResponseMeta` (Json, optional) — tokens, latency, etc. if you want
- `createdAt`, `updatedAt`

### 3) `Recipe` (final)
- `id`
- `title` (optional convenience column)
- `data` (Json) — final, user-confirmed content
- `createdAt`, `updatedAt`

> Speed lever stays the same: **store draft and final as JSON first**. Avoid early relational modeling for ingredients/steps.

---

## AI Pipeline Design (Minimal, robust)
### Adapter (only one now)
- `pasteTextAdapter(rawText)` → creates `RawInput`

### Passes
#### A) Preprocess (still deterministic, small)
- normalize newlines, whitespace
- normalize unicode fractions (½ → 1/2)
- normalize bullets / weird unicode
- output: `cleanedText`

#### B) LLM Extract → `DraftRecipe`
- single LLM call that returns **strict JSON** in your DraftRecipe shape
- hard rules:
  - **JSON only** (no prose)
  - **don’t invent** missing data
  - always keep `originalLine` for each ingredient
  - if uncertain: `parseStatus = "RAW"` + add an issue and/or low confidence

#### C) Validate + Repair + Fallback (server-side)
- Validate LLM output with **Zod**
- If invalid:
  - **Repair attempt (1x)**: “fix JSON to match schema; output JSON only”
  - If still invalid → **fallback draft**
    - `title = "Untitled recipe"`
    - `ingredients = [] or raw bullet lines`
    - `steps = [cleanedText]`
    - add issue `SCHEMA_INVALID_FALLBACK`

#### D) Score + Issues
Compute:
- found ingredients? found steps?
- ingredient parse rate (how many PARSED vs RAW)
- suspicious outputs (e.g. empty arrays, steps are too long, etc.)

Output:
- `overallConfidence`
- `issues[]` (human-readable warnings)
- **always return a draft; never throw**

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

> For MVP, keep quantity/unit parsing permissive; let the user correct it in the editor.

---

## API Surface (Minimal)
### 1) `POST /api/drafts`
Body:
- `{ rawText: string }`

Server:
- create `RawInput` (rawText + cleanedText + hash)
- call `runAiPipeline(cleanedText, promptVersion)`
- validate/repair/fallback
- create `RecipeDraft` (draft JSON + confidence + issues + model + promptVersion)
- return `{ draftId, draft, issues, confidence }`

### 2) `GET /api/drafts/:id`
- returns `{ rawText, cleanedText?, draft, confidence, issues, model, promptVersion }`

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
- Compute `sha256(normalizedCleanedText)`
- Store on `RawInput`
- If same hash already exists recently:
  - option A: reuse existing **latest** draft
  - option B: create a new draft but reference the existing RawInput (depends on your UX)

---

## Fixtures + Regression Workflow (Even more important with AI)
- Create a `/fixtures` folder with pasted recipes:
  - start with 10 → grow to 20–40
- Store per fixture:
  - input text
  - expected minimums (non-empty title? ingredient count? steps count?)
- Add a small script that:
  - runs pipeline on all fixtures
  - prints: confidence + top issues + parse rates
- Track **promptVersion**:
  - any prompt/schema change increments promptVersion
  - rerun fixtures; compare quality manually

---

## 3-Week Schedule (≈60 hours) — **AI-first**
### Week 1 (20h) — “Paste → AI draft exists”
- Prisma models: `RawInput`, `RecipeDraft` (+ model/promptVersion)
- `POST /api/drafts`:
  - preprocess → LLM extract → Zod validate → store draft
  - implement repair attempt + fallback draft
- UI: paste page + draft page (basic editor + show source + issues)
- 10 fixtures

**Deliverable**: every paste produces a draft editor (even if messy).

---

### Week 2 (20h) — “Make AI output reliable + editor usable”
- Improve prompt & schema stability:
  - don’t invent rule
  - `originalLine` always present
  - RAW vs PARSED status usage
- Better validation feedback:
  - issues UX, highlight low confidence
- Editor upgrades:
  - row-based list editing, reorder, add/remove
- Add final save (`Recipe`) + Zod validation
- Expand fixtures to 20–25

**Deliverable**: most pasted recipes produce a usable editable draft with clear warnings.

---

### Week 3 (20h) — “Harden + cost controls + foundations for OCR/URL”
- Dedupe/idempotency via hash
- Store promptVersion + model consistently; add provider meta (optional)
- Robust preprocessing (unicode bullets, wrapped lines, noisy paste)
- Regression suite workflow in repo docs
- Optional: lightweight deterministic post-processing (NOT required)
  - normalize units/fractions
  - tidy ingredient spacing
  - keep it safe and reversible

**Deliverable**: stable AI-first MVP that’s debuggable and ready to add OCR/URL adapters.

---

## Stack Change?
- **No change needed**. Next.js + Prisma + Postgres is fine.
- Speed comes from:
  - AI-first extraction + strict validation
  - drafts stored as JSON
  - promptVersion-based iteration
  - fixtures-driven regression

---

## Definition of Done (MVP)
- Pasted text always creates a DraftRecipe (never crashes)
- Draft is editable and can be saved as a final Recipe
- Raw source is always preserved and viewable
- Uncertainty is explicit (issues + confidence)
- LLM output is schema-validated; invalid output repairs/falls back safely
- Pipeline is modular so OCR/URL can be added later by new adapters that emit raw text
``
