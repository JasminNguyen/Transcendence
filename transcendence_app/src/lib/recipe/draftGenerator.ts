import { DRAFT_SCHEMA } from "./draftGenerator.schema";
import type { DraftGenerationResult, DraftRecipe } from "./draftGenerator.types";
import { buildHeuristicDraft, shouldRejectHeuristic } from "./draftGenerator.heuristicDraft";
import fs from "fs";

export const PROMPT_VERSION = "v4";

function getOutputText(payload: any): string | null {
  if (typeof payload?.output_text === "string") {
    return payload.output_text;
  }

  const output = payload?.output;
  if (!Array.isArray(output)) {
    return null;
  }

  const parts: string[] = [];
  for (const item of output) {
    const content = item?.content;
    if (!Array.isArray(content)) {
      continue;
    }
    for (const part of content) {
      if (part?.type === "output_text" && typeof part.text === "string") {
        parts.push(part.text);
      }
    }
  }

  return parts.length > 0 ? parts.join("") : null;
}

function extractJson(text: string): string | null {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) {
    return null;
  }
  return text.slice(first, last + 1);
}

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

async function requestOpenAI(
  apiKey: string,
  model: string,
  inputText: string,
  maxOutputTokens: number,
  reasoningEffort: "low" | "medium" | "high",
  timeoutMs: number
) {
  const prompt = fs.readFileSync("./src/llm/recipe_draft_prompt_v4.txt", "utf-8");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model,
      reasoning: { effort: reasoningEffort },
      ...(Number.isFinite(maxOutputTokens) && maxOutputTokens > 0
        ? { max_output_tokens: maxOutputTokens }
        : {}),
      input: [
        {
          role: "system",
          content: prompt,
        },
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

  const responseData = await response.json();
  return { ok: response.ok, status: response.status, responseData };
}

const HEURISTIC_REJECTION_DRAFT = {
  meta: { title: null, servings: null, time: null, descShort: null },
  ingredients: [],
  steps: [],
  issues: [{ code: "NOT_A_RECIPE", severity: "error" as const, message: "Input is not a cooking recipe." }],
  confidence: 0,
};

export async function generateDraftFromText(cleanedText: string): Promise<DraftGenerationResult> {
  if (shouldRejectHeuristic(cleanedText)) {
    return {
      draft: HEURISTIC_REJECTION_DRAFT,
      model: "heuristic",
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: { source: "heuristic-reject" },
      rejected: true,
    };
  }

  const model = process.env.OPENAI_DRAFT_MODEL ?? "gpt-5-nano";
  const maxOutputTokens = Number(process.env.OPENAI_DRAFT_MAX_OUTPUT_TOKENS ?? "7000");
  const timeoutMs = Number(process.env.OPENAI_DRAFT_TIMEOUT_MS ?? "90000");
  const reasoningEffort =
    (process.env.OPENAI_DRAFT_REASONING_EFFORT as "low" | "medium" | "high" | undefined) ?? "low";
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      draft: buildHeuristicDraft(cleanedText, {
        code: "OPENAI_KEY_MISSING",
        message: "OPENAI_API_KEY is not set.",
        severity: "error",
      }),
      model: "heuristic",
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: { source: "heuristic" },
    };
  }

  try {
    const { ok, status, responseData } = await requestOpenAI(
      apiKey,
      model,
      cleanedText,
      maxOutputTokens,
      reasoningEffort,
      timeoutMs
    );

    if (!ok) {
      const errorMessage =
        responseData?.error?.message ?? `OpenAI request failed with status ${status}.`;
      return {
        draft: buildHeuristicDraft(cleanedText, {
          code: "OPENAI_HTTP_ERROR",
          message: errorMessage,
          severity: "error",
        }),
        model: responseData?.model ?? model,
        promptVersion: PROMPT_VERSION,
        providerResponseMeta: {
          id: responseData?.id,
          status,
          error: responseData?.error,
        },
      };
    }

    const outputText = getOutputText(responseData);

    if (ok && outputText) {
      try {
        const direct = JSON.parse(outputText);
        if (isDraftRecipe(direct)) {
          return {
            draft: direct,
            model: responseData?.model ?? model,
            promptVersion: PROMPT_VERSION,
            providerResponseMeta: {
              id: responseData?.id,
              status: responseData?.status,
              usage: responseData?.usage,
            },
            ...(isRejected(direct) ? { rejected: true as const } : {}),
          };
        }
      } catch {
        // fall through to recovery
      }
    }

    if (outputText) {
      const extracted = extractJson(outputText);
      if (extracted) {
        try {
          const parsed = JSON.parse(extracted);
          if (isDraftRecipe(parsed)) {
            return {
              draft: parsed,
              model: responseData?.model ?? model,
              promptVersion: PROMPT_VERSION,
              providerResponseMeta: {
                id: responseData?.id,
                status: responseData?.status,
                usage: responseData?.usage,
                recovered: true,
              },
              ...(isRejected(parsed) ? { rejected: true as const } : {}),
            };
          }
        } catch {
          // fall through to heuristic
        }
      }
    }

    const isIncomplete = responseData?.status === "incomplete";
    return {
      draft: buildHeuristicDraft(cleanedText, {
        code: isIncomplete ? "OPENAI_INCOMPLETE" : "OPENAI_PARSE_FAILED",
        message: isIncomplete
          ? `OpenAI response was incomplete (token budget exhausted). Reasoning tokens: ${responseData?.usage?.output_tokens_details?.reasoning_tokens ?? "unknown"}. Raise OPENAI_DRAFT_MAX_OUTPUT_TOKENS.`
          : "OpenAI output was not valid DraftRecipe JSON.",
        severity: "warning",
      }),
      model: responseData?.model ?? model,
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {
        id: responseData?.id,
        status: responseData?.status,
        usage: responseData?.usage,
      },
    };
  } catch (error: unknown) {
    const isTimeout =
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name?: string }).name === "TimeoutError";
    const errorMessage = isTimeout
      ? `OpenAI request timed out after ${timeoutMs / 1000}s.`
      : error instanceof Error
        ? error.message
        : String(error);
    return {
      draft: buildHeuristicDraft(cleanedText, {
        code: "OPENAI_REQUEST_FAILED",
        message: errorMessage,
        severity: "error",
      }),
      model,
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: { error: errorMessage },
    };
  }
}
