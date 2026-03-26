/**
 * Core draft generation orchestrator.
 * Streams a structured recipe draft from cleaned input text via the OpenAI Responses API.
 * Falls back to the heuristic parser when the API key is absent or AI output is unparseable.
 * Exports: streamDraftFromText (async generator), PROMPT_VERSION (string constant).
 */
import { DRAFT_SCHEMA } from "./draftGenerator.schema";
import type { DraftGenerationResult, DraftRecipe, DraftStreamEvent } from "./draftGenerator.types";
import { buildHeuristicDraft, shouldRejectHeuristic } from "./draftGenerator.heuristicDraft";
import fs from "fs";
import path from "path";

export const PROMPT_VERSION = "v5";

/**
 * Extracts the outermost JSON object from a string by finding the first "{" and last "}".
 * Used as a recovery step when the AI streams extra text around the JSON payload.
 * @param text Raw accumulated Server-Sent Events (SSE) text from the OpenAI stream.
 * @returns Substring from first "{" to last "}", or null if no valid bounds found.
 */
function extractJson(text: string): string | null {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) {
    return null;
  }
  return text.slice(first, last + 1);
}

/**
 * Type guard: returns true if value is a structurally valid DraftRecipe.
 * Checks for required top-level fields only — does not validate nested shapes.
 * @param value Unknown value to test.
 * @returns True if value satisfies the minimum DraftRecipe structure.
 */
function isDraftRecipe(value: unknown): value is DraftRecipe {
  if (!value || typeof value !== "object") {
    return false;
  }
  const draft = value as DraftRecipe;
  return (
    !!draft.meta &&
    Array.isArray(draft.ingredients) &&
    Array.isArray(draft.steps) &&
    Array.isArray(draft.issues) &&
    typeof draft.confidence === "number"
  );
}

function isRejected(draft: DraftRecipe): boolean {
  return draft.issues.some((i) => i.code === "NOT_A_RECIPE");
}

/**
 * Sends a streaming request to the OpenAI Responses API with JSON schema enforcement.
 * Reads the prompt template from disk at `src/llm/recipe_draft_prompt_v5.txt`.
 * Applies AbortSignal.timeout for the given timeoutMs.
 * @param apiKey OpenAI API key (Bearer token).
 * @param model Model identifier (e.g. "gpt-5-nano").
 * @param inputText Cleaned recipe text to send as user message.
 * @param maxOutputTokens Token budget for the completion (0 = no limit).
 * @param reasoningEffort Reasoning level: "low" | "medium" | "high".
 * @param timeoutMs Hard timeout in milliseconds before aborting the request.
 * @returns Raw fetch Response with a streaming body.
 */
async function requestOpenAIStream(
  apiKey: string,
  model: string,
  inputText: string,
  maxOutputTokens: number,
  reasoningEffort: "low" | "medium" | "high",
  timeoutMs: number
): Promise<Response> {
  const prompt = fs.readFileSync(
    path.join(process.cwd(), "src/llm/recipe_draft_prompt_v5.txt"),
    "utf-8"
  );
  return fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model,
      stream: true,
      reasoning: { effort: reasoningEffort },
      ...(Number.isFinite(maxOutputTokens) && maxOutputTokens > 0
        ? { max_output_tokens: maxOutputTokens }
        : {}),
      input: [
        { role: "system", content: prompt },
        { role: "user", content: inputText },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "recipe_draft",
          schema: DRAFT_SCHEMA,
          strict: true,
        },
      },
    }),
  });
}

const HEURISTIC_REJECTION_DRAFT = {
  meta: { title: null, servings: null, time: null, descShort: null },
  ingredients: [],
  steps: [],
  issues: [
    { code: "NOT_A_RECIPE", severity: "error" as const, message: "Input is not a cooking recipe." },
  ],
  confidence: 0,
};

/**
 * Streams a recipe draft from cleaned input text via the OpenAI Responses API.
 * Yields delta events for each text chunk, a complete event when the response
 * finishes, or an error event on failure.
 *
 * Server-Sent Events (SSE) parsing: each server-sent event chunk may include an 'event:' line before 'data:';
 * only the 'data:' line is extracted per chunk.
 *
 * Note: the `complete` event carries a `_result` field (internal only — not
 * forwarded to the client). `DraftStreamEvent.complete` only exposes `draftId`;
 * the generate route reads `_result` to persist the final draft to the DB.
 *
 * Fallback: when OPENAI_API_KEY is unset or the AI output fails to parse, the
 * heuristic parser is used so dev environments never hard-fail.
 *
 * @param cleanedText Pre-processed recipe text (output of preprocessRawRecipe).
 */
export async function* streamDraftFromText(
  cleanedText: string
): AsyncGenerator<DraftStreamEvent & { _result?: DraftGenerationResult }> {
  if (shouldRejectHeuristic(cleanedText)) {
    yield {
      type: "complete",
      draftId: "",
      _result: {
        draft: HEURISTIC_REJECTION_DRAFT,
        model: "heuristic",
        promptVersion: PROMPT_VERSION,
        providerResponseMeta: { source: "heuristic-reject" },
        rejected: true,
      },
    };
    return;
  }

  const model = process.env.OPENAI_DRAFT_MODEL ?? "gpt-5-nano";
  const maxOutputTokens = Number(process.env.OPENAI_DRAFT_MAX_OUTPUT_TOKENS ?? "7000");
  const timeoutMs = 120_000;
  const reasoningEffort =
    (process.env.OPENAI_DRAFT_REASONING_EFFORT as "low" | "medium" | "high" | undefined) ?? "low";
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    yield {
      type: "complete",
      draftId: "",
      _result: {
        draft: buildHeuristicDraft(cleanedText, {
          code: "OPENAI_KEY_MISSING",
          message: "OPENAI_API_KEY is not set.",
          severity: "error",
        }),
        model: "heuristic",
        promptVersion: PROMPT_VERSION,
        providerResponseMeta: { source: "heuristic" },
      },
    };
    return;
  }

  let accumulatedText = "";
  let resolvedModel = model;
  let providerResponseMeta: Record<string, unknown> = {};

  try {
    const response = await requestOpenAIStream(
      apiKey,
      model,
      cleanedText,
      maxOutputTokens,
      reasoningEffort,
      timeoutMs
    );

    if (!response.ok) {
      const errData: unknown = await response.json().catch(() => null);
      const errorMessage =
        (errData as { error?: { message?: string } } | null)?.error?.message ??
        `OpenAI request failed with status ${response.status}.`;
      yield { type: "error", code: "OPENAI_HTTP_ERROR", message: errorMessage };
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      yield { type: "error", code: "OPENAI_NO_BODY", message: "No response body from OpenAI." };
      return;
    }

    const decoder = new TextDecoder();
    let sseBuffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });

      const parts = sseBuffer.split("\n\n");
      sseBuffer = parts.pop() ?? "";

      for (const part of parts) {
        const dataLine = part.split("\n").find((l) => l.startsWith("data: "));
        if (!dataLine) continue;
        const raw = dataLine.slice(6).trim();
        if (raw === "[DONE]") continue;

        let event: unknown;
        try {
          event = JSON.parse(raw);
        } catch {
          continue;
        }

        const eventObj = event as { type?: string; delta?: unknown; response?: unknown };
        if (
          eventObj?.type === "response.output_text.delta" &&
          typeof eventObj?.delta === "string"
        ) {
          accumulatedText += eventObj.delta;
          yield { type: "delta", text: eventObj.delta };
        } else if (eventObj?.type === "response.completed") {
          const res = eventObj.response as
            | {
                model?: string;
                id?: string;
                status?: string;
                usage?: unknown;
              }
            | undefined;
          resolvedModel = res?.model ?? model;
          providerResponseMeta = {
            id: res?.id,
            status: res?.status,
            usage: res?.usage,
          };
        }
      }
    }

    let draftResult: DraftGenerationResult;
    try {
      const direct = JSON.parse(accumulatedText);
      if (isDraftRecipe(direct)) {
        draftResult = {
          draft: direct,
          model: resolvedModel,
          promptVersion: PROMPT_VERSION,
          providerResponseMeta,
          ...(isRejected(direct) ? { rejected: true as const } : {}),
        };
      } else {
        throw new Error("not a DraftRecipe");
      }
    } catch {
      const extracted = extractJson(accumulatedText);
      if (extracted) {
        try {
          const parsed = JSON.parse(extracted);
          if (isDraftRecipe(parsed)) {
            draftResult = {
              draft: parsed,
              model: resolvedModel,
              promptVersion: PROMPT_VERSION,
              providerResponseMeta: { ...providerResponseMeta, recovered: true },
              ...(isRejected(parsed) ? { rejected: true as const } : {}),
            };
          } else {
            throw new Error("extracted JSON not a DraftRecipe");
          }
        } catch {
          draftResult = {
            draft: buildHeuristicDraft(cleanedText, {
              code: "OPENAI_PARSE_FAILED",
              message: "OpenAI output was not valid DraftRecipe JSON.",
              severity: "warning",
            }),
            model: resolvedModel,
            promptVersion: PROMPT_VERSION,
            providerResponseMeta,
          };
        }
      } else {
        draftResult = {
          draft: buildHeuristicDraft(cleanedText, {
            code: "OPENAI_PARSE_FAILED",
            message: "OpenAI output was not valid DraftRecipe JSON.",
            severity: "warning",
          }),
          model: resolvedModel,
          promptVersion: PROMPT_VERSION,
          providerResponseMeta,
        };
      }
    }

    yield { type: "complete", draftId: "", _result: draftResult };
  } catch (error: unknown) {
    const isTimeout =
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name?: string }).name === "TimeoutError";
    const message = isTimeout
      ? `OpenAI request timed out after ${timeoutMs / 1000}s.`
      : error instanceof Error
        ? error.message
        : String(error);
    yield { type: "error", code: "OPENAI_REQUEST_FAILED", message };
  }
}
