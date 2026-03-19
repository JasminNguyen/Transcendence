# Handle Streaming — Draft Generation

## Goal

Display the recipe draft progressively as the AI response arrives, instead of waiting for the full response before rendering anything.

## Why

Reasoning models (e.g. `o4-mini`) can take 10–30s. With the current implementation the UI blocks the entire time. Streaming allows immediate feedback and avoids the 30s `AbortSignal.timeout`.

## Architecture

### Problem with structured JSON output

OpenAI's `json_schema` response is not valid JSON until complete — you can't parse fields incrementally by default. Two approaches:

1. **Stream raw text + partial JSON parsing** (preferred) — show fields as they complete
2. **Stream raw text only** — show raw building text, swap to structured view at end

**Decision: approach 1.** Hand-roll a `tryParsePartial` helper (no new dependencies). Show structured fields (title, ingredients, steps) as they accumulate; fall back to a spinner/skeleton for fields not yet present.

---

## Decisions on Open Questions

- **Deduplication hit**: return a regular `NextResponse.json` (same shape as today, with `reused: true`). The client detects a non-streaming JSON response and redirects immediately — no streaming needed for a cache hit.
- **Partial JSON**: hand-roll `tryParsePartial` (try closing brackets/braces). Enough for title → ingredients → steps ordering.
- **Display strategy**: show structured fields as they complete; raw JSON text not shown to user.

---

## Implementation Plan

### 1. `streamDraftFromText` in `draftGenerator.ts`

Add a streaming variant alongside the existing `generateDraftFromText`. The non-streaming version stays for retry and deduplication paths.

The existing `requestOpenAI` helper is already extracted at line 61 — the streaming variant adds `stream: true` and handles SSE instead of buffering `response.json()`.

Event types to add to `draftGenerator.types.ts`:

```ts
export type DraftStreamEvent =
  | { type: "delta"; text: string }
  | { type: "complete"; result: DraftGenerationResult }
  | { type: "error"; code: string; message: string };
```

Signature + required JSDoc (function is > 3 lines — per coding conventions):

```ts
/**
 * Streams a recipe draft from cleaned input text via the OpenAI Responses API.
 * Yields delta events for each text chunk, a complete event with the final
 * DraftGenerationResult when the response finishes, or an error event on failure.
 * @param cleanedText Pre-processed recipe text (output of preprocessRawRecipe)
 */
export async function* streamDraftFromText(
  cleanedText: string,
): AsyncGenerator<DraftStreamEvent>
```

Implementation notes:
- Add `stream: true` to the OpenAI Responses API request body (alongside existing params)
- Raise timeout to `120_000` (stream keeps the connection alive — no need to wait for full response)
- OpenAI Responses API SSE event of interest: `response.output_text.delta` — contains `{ delta: string }`; final event `response.completed` contains the full response object
- Accumulate deltas into a buffer, yield `{ type: "delta", text: chunk }` per chunk
- On `response.completed`: parse accumulated text → `DraftGenerationResult`, yield `{ type: "complete", result }`
- On fetch/parse error: yield `{ type: "error", ... }`
- Heuristic rejection check (`shouldRejectHeuristic`) happens before the OpenAI call — same as `generateDraftFromText`
- No API key → yield `complete` with heuristic fallback (same logic as non-streaming path)

**Unit resolution stays at the route level** — `resolveDraftUnits` is called on the `complete` event in the stream route, not inside `streamDraftFromText`.

### 2. `/api/drafts/stream/route.ts`

New Next.js App Router route returning a `ReadableStream` as SSE. File: `src/app/api/drafts/stream/route.ts`.

Add a file-level description comment at the top (per coding conventions):

```ts
/**
 * POST /api/drafts/stream
 * SSE endpoint for streaming recipe draft generation.
 * Returns text/event-stream for new inputs; falls back to JSON for deduplication hits.
 */
```

Sequence:
1. Auth check (`getAuthenticatedUser`) → 401 if unauthenticated
2. Validate + preprocess input (same as POST `/api/drafts`)
3. SHA-256 deduplication check — if existing draft found: return `NextResponse.json({ rawInput, draft, reused: true })` immediately (no streaming)
4. Save `RawInput` to DB before streaming starts (so `draftId` can be linked after)
5. Build SSE `ReadableStream` that pipes `streamDraftFromText`:
   - `delta` events → forward as `data: {"type":"delta","text":"..."}` SSE lines
   - `complete` event → call `resolveDraftUnits`, save `RecipeDraft` to DB, send `data: {"type":"complete","draftId":"..."}` + `data: [DONE]`
   - `error` event → send `data: {"type":"error",...}` + close stream
6. Return `new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } })`

```ts
return new Response(stream, {
  headers: {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
  },
});
```

**Note**: deduplication hit → regular `NextResponse.json`, not a stream. The client must handle both (detect `Content-Type`).

### 3. Client — `InputForm.tsx`

`InputForm.tsx` at `src/app/(app)/recipeInput/InputForm.tsx` currently does a plain `fetch` to `/api/drafts` and redirects on success.

Replace with streaming fetch to `/api/drafts/stream`:

```ts
const response = await fetch("/api/drafts/stream", {
  method: "POST",
  body: JSON.stringify({ rawText, sourceType: "PASTE" }),
  headers: { "Content-Type": "application/json" },
});

// Deduplication hit: regular JSON response
if (response.headers.get("Content-Type")?.includes("application/json")) {
  const data = await response.json();
  router.push(`/recipeInput/drafts/${data.draft.id}`);
  return;
}

// Streaming response
const reader = response.body!.getReader();
const decoder = new TextDecoder();
let buffer = "";

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });

  const parts = buffer.split("\n\n");
  buffer = parts.pop() ?? ""; // keep incomplete last chunk

  for (const part of parts) {
    if (!part.startsWith("data: ")) continue;
    const raw = part.slice(6).trim();
    if (raw === "[DONE]") return;
    const event = JSON.parse(raw) as DraftStreamEvent;

    if (event.type === "delta") setPartialText(t => t + event.text);
    if (event.type === "complete") router.push(`/recipeInput/drafts/${event.draftId}`);
    if (event.type === "error") setError(event.message);
  }
}
```

State additions to `InputForm.tsx`:
- `partialText: string` — accumulated raw JSON text from deltas
- `partialDraft: Partial<DraftRecipe> | null` — result of `tryParsePartial(partialText)`

During streaming, replace the current "Processing your recipe..." modal with a progressive preview panel showing whatever fields are parseable.

### 4. Partial JSON display

```ts
import type { DraftRecipe } from "@/lib/recipe/draftGenerator.types";

function tryParsePartial(text: string): Partial<DraftRecipe> | null {
  try { return JSON.parse(text); } catch {}
  for (const suffix of ['"}]}', '"]}', "}]}", "}}"]) {
    try { return JSON.parse(text + suffix); } catch {}
  }
  return null;
}
```

Display strategy during stream:
- `partial.meta?.title` → show title as soon as it appears
- `partial.ingredients` (array, may be incomplete) → render rows as they arrive
- `partial.steps` (array) → render steps as they arrive
- Missing fields → skeleton/spinner placeholder

On `complete` event → redirect to `/recipeInput/drafts/[id]` as today.

---

## Files to touch

| File | Change |
|------|--------|
| `src/lib/recipe/draftGenerator.types.ts` | Add `DraftStreamEvent` type |
| `src/lib/recipe/draftGenerator.ts` | Add `streamDraftFromText` async generator |
| `src/app/api/drafts/stream/route.ts` | New SSE route (POST only) |
| `src/app/(app)/recipeInput/InputForm.tsx` | Replace `fetch /api/drafts` with streaming fetch + progressive display |

---

## Notes on current codebase (as of 2026-03-19)

- `DraftRecipe.meta` now includes `descShort: string | null` — include in partial display if present
- `requestOpenAI` is already extracted as a named helper in `draftGenerator.ts:61` — reuse its parameter pattern for the streaming variant
- `resolveDraftUnits` + `buildUnitLookup` are imported in the route, not in `draftGenerator.ts` — keep this separation; call `resolveDraftUnits` on the `complete` event in the stream route before saving to DB
- The existing modal overlay in `InputForm.tsx` (lines 46–57) can be repurposed as the streaming progress container
