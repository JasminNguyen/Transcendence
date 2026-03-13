# Recipe Input Workflow

This document explains the end-to-end workflow for recipe input: from raw text submission to persisted draft output.

**Overview**
The recipe input flow accepts raw recipe text (paste, OCR, or URL), normalizes it, generates a structured draft, and stores both the raw input and draft for later review.

**Key Files**
- API route: `transcendence_app/src/app/api/drafts/route.ts`
- Preprocessing: `transcendence_app/src/lib/recipe/preprocess.ts`
- Draft generation: `transcendence_app/src/lib/recipe/draftGenerator.ts`
- Draft view: `transcendence_app/src/app/(app)/recipeInput/drafts/[id]/page.tsx`
- Models: `transcendence_app/prisma/schema.prisma`

**Key Files (publish)**
- Publish handler: `transcendence_app/src/app/api/recipes/route.ts`
- Publish button: `transcendence_app/src/app/(app)/recipeInput/drafts/[id]/PublishDraftButton.tsx`

**Data Model**
- `RawInput`: stores the original text, cleaned text, source type (`PASTE` | `OCR` | `URL`), a SHA-256 content hash, and an optional `createdById` user reference.
- `RecipeDraft`: stores the generated draft JSON, issues JSON, confidence float, model name, prompt version, and provider response metadata.
- `Recipe`: published recipe; currently has `author String?` (placeholder). Planned migration adds `authorId String?` FK to User — see `Recipe_Input_user_management_plan.md`.

**Request Flow**
1. Client sends a POST to `/api/drafts` with `rawText`, `sourceType` (default `PASTE`), and optional `createdById`.
2. The API validates the payload and runs `preprocessRawRecipe(rawText)` to normalize content.
3. A SHA-256 hash of `cleanedText` is computed to deduplicate requests.
4. If a matching `RawInput` exists and already has a draft, the latest draft is returned with `reused: true` and HTTP 200.
5. If a matching `RawInput` exists but has no draft yet, a new draft is generated and stored, returned with `reused: true` and HTTP 201.
6. Otherwise, a new `RawInput` and a new `RecipeDraft` are created and returned with HTTP 201.

**Publish Flow**
From the draft viewer, the user clicks "Publish recipe". `PublishDraftButton` POSTs `{ draftId }` to `POST /api/recipes`, which validates the draft, creates a `Recipe` row, upserts `Ingredient` rows, creates `RecipeIngredient` rows, and returns `{ recipeId }`. On success the client redirects to `/recipe/[recipeId]`.

**Auth / Ownership (planned)**
Auth gates and ownership enforcement are not yet implemented. See `Recipe_Input_user_management_plan.md` for the full plan. Until implemented: any authenticated or unauthenticated user can submit, view, and publish drafts.

**Preprocessing**
`preprocessRawRecipe` performs light normalization to make parsing more reliable.
- Converts common fraction characters (e.g., ½) to decimal text.
- Normalizes newlines to `\n`.
- Collapses repeated whitespace within lines.
- Normalizes common bullet characters to `- `.

**Draft Generation**
`generateDraftFromText` attempts an OpenAI JSON-schema response and falls back to a heuristic parser if needed.
- OpenAI request uses the Responses API with strict JSON schema (prompt version `v4`).
- All output text fields are always in English; the model translates non-English input.
- If JSON parsing fails or output is missing, a deterministic heuristic parser builds a draft.
- If the response is truncated (`status: "incomplete"`), an `OPENAI_INCOMPLETE` issue is added and the heuristic draft is returned.
- The heuristic parser:
  - Uses the first non-empty line as title.
  - Detects `Ingredients` and `Instructions`/`Preparation`/`Method`/`Directions` sections by headings.
  - Extracts ingredient lines and step lines from those sections.
- `providerResponseMeta` stores `id`, `status`, `usage` from the OpenAI response, and `recovered: true` when JSON was extracted via fallback.

**Returned Draft Shape**
The draft is always returned with a consistent JSON shape.
- `meta`: `title`, `servings`, `time`
- `ingredients`: array of objects with `originalLine`, `quantityRaw`, `unitRaw`, `nameRaw`, `noteRaw`, `parseStatus`, `confidence`
- `steps`: array of objects with `text`, `confidence`
- `issues`: array of objects with `code`, `message`, `severity` (`"info"` | `"warning"` | `"error"`)
- `confidence`: numeric score (0–1)

**Draft View**
The draft page at `/recipeInput/drafts/[id]` renders:
- Header with title, servings, and time.
- Ingredients list showing the original line, parse status badge, and confidence percentage.
- Steps list as an ordered list; leading step numbers (e.g. `1.`, `1)`) in the stored text are stripped to avoid duplicate numbering.
- Issues list showing severity and message.
- Source text panel showing the cleaned text (falls back to raw text).

**Operational Notes**
- Set `OPENAI_API_KEY` to enable model-based drafting; omitting it falls back to heuristics immediately.
- `OPENAI_DRAFT_MODEL` controls the model (default `gpt-5-nano`).
- `OPENAI_DRAFT_MAX_OUTPUT_TOKENS` controls the output token budget (default `5000`).
- `OPENAI_DRAFT_REASONING_EFFORT` sets reasoning effort: `low` | `medium` | `high` (default `low`).
- When OpenAI output is invalid, the system still returns a valid draft using heuristics.

**Known Issues (deferred)**
- Servings field parsing is unreliable — needs value + unit separation (e.g. "8 portions" → `8` + `portions`).
- Title enforcement in the prompt is weak — title can be missing or vague.
- Prompt constraints could be tighter to reduce the need for manual editing.
