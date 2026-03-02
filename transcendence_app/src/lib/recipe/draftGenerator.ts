type DraftIssue = {
  code: string;
  message: string;
  severity: "info" | "warning" | "error";
};

type DraftIngredient = {
  originalLine: string;
  quantityRaw: string | null;
  unitRaw: string | null;
  nameRaw: string | null;
  noteRaw: string | null;
  parseStatus: string;
  confidence: number | null;
};

type DraftStep = {
  text: string;
  confidence: number | null;
};

export type DraftRecipe = {
  meta: {
    title: string | null;
    servings: string | null;
    time: string | null;
  };
  ingredients: DraftIngredient[];
  steps: DraftStep[];
  issues: DraftIssue[];
  confidence: number;
};

export type DraftGenerationResult = {
  draft: DraftRecipe;
  model: string;
  promptVersion: string;
  providerResponseMeta: Record<string, unknown>;
};

const PROMPT_VERSION = "v1";

const DRAFT_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    meta: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: ["string", "null"] },
        servings: { type: ["string", "null"] },
        time: { type: ["string", "null"] },
      },
      required: ["title", "servings", "time"],
    },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          originalLine: { type: "string" },
          quantityRaw: { type: ["string", "null"] },
          unitRaw: { type: ["string", "null"] },
          nameRaw: { type: ["string", "null"] },
          noteRaw: { type: ["string", "null"] },
          parseStatus: { type: "string" },
          confidence: { type: ["number", "null"] },
        },
        required: [
          "originalLine",
          "quantityRaw",
          "unitRaw",
          "nameRaw",
          "noteRaw",
          "parseStatus",
          "confidence",
        ],
      },
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          text: { type: "string" },
          confidence: { type: ["number", "null"] },
        },
        required: ["text", "confidence"],
      },
    },
    issues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          code: { type: "string" },
          message: { type: "string" },
          severity: { type: "string" },
        },
        required: ["code", "message", "severity"],
      },
    },
    confidence: { type: "number" },
  },
  required: ["meta", "ingredients", "steps", "issues", "confidence"],
};

function buildFallbackDraft(cleanedText: string, issue: DraftIssue): DraftRecipe {
  return {
    meta: { title: null, servings: null, time: null },
    ingredients: [],
    steps: cleanedText ? [{ text: cleanedText, confidence: null }] : [],
    issues: [issue],
    confidence: 0,
  };
}

function isDraftRecipe(value: unknown): value is DraftRecipe {
  if (!value || typeof value !== "object") {
    return false;
  }
  const draft = value as DraftRecipe;
  if (
    !draft.meta ||
    typeof draft.meta !== "object" ||
    !Array.isArray(draft.ingredients) ||
    !Array.isArray(draft.steps) ||
    !Array.isArray(draft.issues) ||
    typeof draft.confidence !== "number"
  ) {
    return false;
  }

  const meta = draft.meta as DraftRecipe["meta"];
  return (
    (meta.title === null || typeof meta.title === "string") &&
    (meta.servings === null || typeof meta.servings === "string") &&
    (meta.time === null || typeof meta.time === "string")
  );
}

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

  if (parts.length === 0) {
    return null;
  }

  return parts.join("");
}

function extractJsonBlock(text: string): string | null {
  const firstBrace = text.indexOf("{");
  if (firstBrace === -1) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = firstBrace; i < text.length; i += 1) {
    const ch = text[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (ch === "\\") {
      escaped = true;
      continue;
    }

    if (ch === "\"") {
      inString = !inString;
      continue;
    }

    if (inString) {
      continue;
    }

    if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(firstBrace, i + 1);
      }
    }
  }

  return null;
}

export async function generateDraftFromText(
  cleanedText: string,
): Promise<DraftGenerationResult> {
  const model = process.env.OPENAI_DRAFT_MODEL ?? "gpt-5";
  const maxOutputTokens = Number(
    process.env.OPENAI_DRAFT_MAX_OUTPUT_TOKENS ?? "800",
  );
  const serviceTier = process.env.OPENAI_SERVICE_TIER ?? "priority";
  const reasoningEffort = process.env.OPENAI_REASONING_EFFORT ?? "low";
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      draft: buildFallbackDraft(cleanedText, {
        code: "OPENAI_KEY_MISSING",
        message: "OPENAI_API_KEY is not set.",
        severity: "error",
      }),
      model: "preprocess",
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: { source: "preprocess" },
    };
  }

  let responseData: any;
  try {
    const startMs = Date.now();
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({
        model,
        ...(Number.isFinite(maxOutputTokens) && maxOutputTokens > 0
          ? { max_output_tokens: maxOutputTokens }
          : {}),
        ...(serviceTier ? { service_tier: serviceTier } : {}),
        ...(reasoningEffort ? { reasoning: { effort: reasoningEffort } } : {}),
        input: [
          {
            role: "system",
            content:
              "Extract a recipe draft. Never invent missing data. Output JSON only.",
          },
          { role: "user", content: cleanedText },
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

    const elapsedMs = Date.now() - startMs;
    responseData = await response.json();

    if (!response.ok) {
      const message =
        typeof responseData?.error?.message === "string"
          ? responseData.error.message
          : "OpenAI request failed.";
      console.error("OpenAI request failed", {
        status: response.status,
        elapsedMs,
        error: responseData?.error,
      });
      return {
        draft: buildFallbackDraft(cleanedText, {
          code: "OPENAI_HTTP_ERROR",
          message,
          severity: "error",
        }),
        model,
        promptVersion: PROMPT_VERSION,
        providerResponseMeta: {
          status: response.status,
          elapsedMs,
          error: responseData?.error,
        },
      };
    }

    console.info("OpenAI request completed", { elapsedMs });
  } catch (error: unknown) {
    return {
      draft: buildFallbackDraft(cleanedText, {
        code: "OPENAI_REQUEST_FAILED",
        message: "OpenAI request failed.",
        severity: "error",
      }),
      model,
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: { error: String(error) },
    };
  }

  const outputText = getOutputText(responseData);
  if (!outputText) {
    console.error("OpenAI empty output payload", {
      model: responseData?.model ?? model,
      id: responseData?.id,
      output: responseData?.output,
      usage: responseData?.usage,
    });
    return {
      draft: buildFallbackDraft(cleanedText, {
        code: "OPENAI_EMPTY_OUTPUT",
        message: "OpenAI returned no output.",
        severity: "error",
      }),
      model,
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {
        id: responseData?.id,
        usage: responseData?.usage,
      },
    };
  }

  try {
    const parsed = JSON.parse(outputText);
    if (!isDraftRecipe(parsed)) {
      return {
        draft: buildFallbackDraft(cleanedText, {
          code: "OPENAI_INVALID_SCHEMA",
          message: "OpenAI output did not match the expected schema.",
          severity: "error",
        }),
        model,
        promptVersion: PROMPT_VERSION,
        providerResponseMeta: {
          id: responseData?.id,
          usage: responseData?.usage,
        },
      };
    }

    return {
      draft: parsed,
      model: responseData?.model ?? model,
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {
        id: responseData?.id,
        usage: responseData?.usage,
      },
    };
  } catch (error: unknown) {
    const extracted = extractJsonBlock(outputText);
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
              usage: responseData?.usage,
              recovered: true,
            },
          };
        }
      } catch {
        // fall through to error handling
      }
    }

    console.error("OpenAI JSON parse failed", {
      outputPreview: outputText.slice(0, 2000),
      outputLength: outputText.length,
    });
    return {
      draft: buildFallbackDraft(cleanedText, {
        code: "OPENAI_JSON_PARSE_FAILED",
        message: "Failed to parse OpenAI output JSON.",
        severity: "error",
      }),
      model,
      promptVersion: PROMPT_VERSION,
      providerResponseMeta: {
        id: responseData?.id,
        usage: responseData?.usage,
        error: String(error),
      },
    };
  }
}
