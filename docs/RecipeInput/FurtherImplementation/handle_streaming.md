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

---

## Implementation Plan

### 1. `streamDraftFromText` in `draftGenerator.ts`

Add a streaming variant alongside the existing `generateDraftFromText`. The non-streaming version stays for retry and deduplication paths.

Event types:

```ts
export type DraftStreamEvent =
  | { type: "delta"; text: string }
  | { type: "complete"; result: DraftGenerationResult }
  | { type: "error"; code: string; message: string };

export async function* streamDraftFromText(
  cleanedText: string,
): AsyncGenerator<DraftStreamEvent>
```

Inside: add `stream: true` to the OpenAI request body, raise timeout to `120_000` (stream keeps connection alive), parse SSE `data:` lines, accumulate `response.output_text.delta` events, yield a `delta` event per chunk, yield `complete` with the final parsed result.

### 2. `/api/drafts/stream` route

New Next.js App Router route returning a `ReadableStream` as SSE.

Sequence:
1. Validate + preprocess input
2. Check deduplication (existing hash → skip streaming, return cached immediately)
3. Save `RawInput` to DB before streaming starts
4. Pipe `streamDraftFromText` generator to SSE stream
5. On `complete` event: save `RecipeDraft` to DB, send final event with `draftId`

```ts
return new Response(stream, {
  headers: {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
  },
});
```

Note: deduplication hit → can return a regular `NextResponse.json` instead of streaming. The client needs to handle both cases.

### 3. Client — fetch + ReadableStream

Do not use `EventSource` — it only supports GET. Use `fetch`:

```ts
const response = await fetch("/api/drafts/stream", {
  method: "POST",
  body: JSON.stringify({ rawText }),
  headers: { "Content-Type": "application/json" },
});

const reader = response.body!.getReader();
const decoder = new TextDecoder();
let buffer = "";

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });

  for (const line of buffer.split("\n\n")) {
    if (!line.startsWith("data: ")) continue;
    const event = JSON.parse(line.slice(6)) as DraftStreamEvent;

    if (event.type === "delta") setRawText(t => t + event.text);
    if (event.type === "complete") setDraft(event.result.draft);
  }
  buffer = "";
}
```

### 4. Partial JSON display

Try parsing accumulated text after each delta:

```ts
function tryParsePartial(text: string): Partial<DraftRecipe> | null {
  try { return JSON.parse(text); } catch {}
  // try closing open structures
  for (const suffix of ['"}]}', '"]}', "}]}", "}}"]) {
    try { return JSON.parse(text + suffix); } catch {}
  }
  return null;
}
```

Or use the `partial-json` npm package (~1kb, no other deps).

Display strategy: render whatever fields are present in the partial parse — title first, then ingredients as they accumulate, then steps. Fall back to skeleton/spinner for missing fields.

---

## Files to touch

| File | Change |
|------|--------|
| `src/lib/recipe/draftGenerator.ts` | Add `streamDraftFromText` generator + `DraftStreamEvent` type |
| `src/app/api/drafts/stream/route.ts` | New SSE route |
| `src/app/recipeInput/page.tsx` (or form component) | Replace fetch with streaming fetch, add progressive display |

## Open questions

- Does the deduplication case (cached draft) warrant a different response format, or skip streaming entirely and redirect?
- Use `partial-json` package or hand-roll partial parse? (hand-roll is simpler, covers enough cases)
- Streaming display: show raw JSON text while building, or only show structured fields once they complete?
