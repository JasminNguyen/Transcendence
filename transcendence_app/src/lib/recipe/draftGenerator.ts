export type DraftIssue = {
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

export const PROMPT_VERSION = "v3";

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

const BULLET_RE = /^\s*(?:-|\*|\u2022|\u25A2|\u25A3|\u25A1|\u25CF|\u25CB)\s*/;
const SECTION_INGREDIENTS = /^ingredients\b/i;
const SECTION_STEPS = /^(instructions|preparation|method|directions)\b/i;
const SKIP_LINE_RE = /^(recipe video|print\b|cook mode|prevent screen|ratings?\b|from \d+ votes?)\b/i;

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

function cleanLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !SKIP_LINE_RE.test(line));
}

function splitSections(text: string) {
  const lines = cleanLines(text);
  const lower = lines.map((line) => line.toLowerCase());

  const ingredientsIdx = lower.findIndex((line) => SECTION_INGREDIENTS.test(line));
  const stepsIdx = lower.findIndex((line) => SECTION_STEPS.test(line));

  const title = lines[0] ?? null;
  const servings = lines.find((line) => /serves?|servings?/i.test(line)) ?? null;
  const time = lines.find((line) => /(prep|cook|total)\b/i.test(line)) ?? null;

  let ingredients: string[] = [];
  let steps: string[] = [];

  if (ingredientsIdx !== -1 && stepsIdx !== -1) {
    if (ingredientsIdx < stepsIdx) {
      // Normal order: ingredients section then steps section
      ingredients = lines.slice(ingredientsIdx + 1, stepsIdx);
      steps = lines.slice(stepsIdx + 1);
    } else {
      // Reversed order: steps section precedes ingredients section
      steps = lines.slice(stepsIdx + 1, ingredientsIdx);
      ingredients = lines.slice(ingredientsIdx + 1);
    }
  } else if (ingredientsIdx !== -1) {
    ingredients = lines.slice(ingredientsIdx + 1);
  } else if (stepsIdx !== -1) {
    steps = lines.slice(stepsIdx + 1);
  } else {
    steps = lines.slice(1);
  }

  return { title, servings, time, ingredients, steps };
}

const KNOWN_UNITS = new Set([
  "tsp", "teaspoon", "teaspoons",
  "tbsp", "tablespoon", "tablespoons",
  "cup", "cups",
  "oz", "ounce", "ounces",
  "lb", "lbs", "pound", "pounds",
  "g", "gram", "grams",
  "kg", "kilogram", "kilograms",
  "ml", "milliliter", "milliliters", "millilitre", "millilitres",
  "l", "liter", "liters", "litre", "litres",
  "pinch", "pinches",
  "dash", "dashes",
  "clove", "cloves",
  "slice", "slices",
  "piece", "pieces",
  "handful",
  "bunch", "bunches",
  "can", "cans",
  "package", "packages", "pkg",
  "stick", "sticks",
  "sprig", "sprigs",
]);

function parseIngredientLine(line: string): DraftIngredient | null {
  if (/:\s*$/.test(line)) {
    return null;
  }

  const cleaned = line.replace(BULLET_RE, "").trim();
  if (!cleaned) {
    return null;
  }

  const quantityMatch = cleaned.match(/^(\d+(?:\s+\d+\/\d+)?|\d+\/\d+|\d+\.\d+)\b/);
  const quantityRaw = quantityMatch ? quantityMatch[0] : null;

  let unitRaw: string | null = null;
  let nameRaw: string | null = cleaned;

  if (quantityRaw) {
    const remainder = cleaned.slice(quantityRaw.length).trim();
    const parts = remainder.split(/\s+/);
    const candidate = parts[0]?.toLowerCase() ?? "";
    if (KNOWN_UNITS.has(candidate)) {
      unitRaw = parts[0] ?? null;
      nameRaw = parts.slice(1).join(" ") || null;
    } else {
      // First word is not a known unit — treat the whole remainder as the name
      nameRaw = remainder || null;
    }
  }

  return {
    originalLine: cleaned,
    quantityRaw,
    unitRaw,
    nameRaw,
    noteRaw: null,
    parseStatus: "RAW",
    confidence: null,
  };
}

function buildHeuristicDraft(text: string, issue?: DraftIssue): DraftRecipe {
  const { title, servings, time, ingredients, steps } = splitSections(text);
  const parsedIngredients = ingredients
    .map(parseIngredientLine)
    .filter((item): item is DraftIngredient => Boolean(item));
  const parsedSteps = steps
    .filter((line) => !SECTION_INGREDIENTS.test(line))
    .filter((line) => !SECTION_STEPS.test(line))
    .map((line) => ({ text: line, confidence: null }));

  const issues: DraftIssue[] = [];
  if (parsedIngredients.length === 0) {
    issues.push({
      code: "MISSING_INGREDIENTS_SECTION",
      message: "No ingredients detected; used heuristic parsing.",
      severity: "warning",
    });
  }
  if (parsedSteps.length === 0) {
    issues.push({
      code: "MISSING_STEPS_SECTION",
      message: "No steps detected; used heuristic parsing.",
      severity: "warning",
    });
  }
  if (issue) {
    issues.push(issue);
  }

  const confidence = parsedIngredients.length && parsedSteps.length ? 0.35 : 0.15;

  return {
    meta: { title, servings, time },
    ingredients: parsedIngredients,
    steps: parsedSteps,
    issues,
    confidence,
  };
}

async function requestOpenAI(
  apiKey: string,
  model: string,
  inputText: string,
  maxOutputTokens: number,
  reasoningEffort: "low" | "medium" | "high",
) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      model,
      reasoning: { effort: reasoningEffort },
      ...(Number.isFinite(maxOutputTokens) && maxOutputTokens > 0
        ? { max_output_tokens: maxOutputTokens }
        : {}),
      input: [
        {
          role: "system",
          content:
            "You are a recipe parser. Return ONLY a JSON object matching the DraftRecipe schema.\n" +
            "No markdown fences, no extra keys, no commentary.\n" +
            "LANGUAGE RULE (mandatory, no exceptions): Every string value in the output MUST be in English. If the recipe is in any other language, translate every text field to English before writing it. This applies to every field listed below.\n\n" +
            "Field semantics:\n" +
            "- meta.title: the recipe name, in English\n" +
            "- meta.servings: servings string as written (e.g. \"4\", \"serves 6\", \"makes 12 cookies\")\n" +
            "- meta.time: combined or total time string (e.g. \"30 min\", \"1 hr 15 min\")\n" +
            "- ingredients[].originalLine: the ingredient line in English (translate if source is not English; e.g. \"500 g Mehl\" → \"500 g flour\")\n" +
            "- ingredients[].quantityRaw: numeric quantity string or null (e.g. \"2\", \"1/2\", \"0.5\")\n" +
            "- ingredients[].unitRaw: unit of measure or null. ONLY a measurement word (e.g. \"cup\", \"tbsp\", \"g\", \"ml\", \"cloves\", \"pinch\"). NEVER the ingredient name itself. When an ingredient is given as a bare count (e.g. \"2 eggs\"), unitRaw must be null.\n" +
            "- ingredients[].nameRaw: ingredient name in English, without quantity, unit, or note (e.g. \"Mehl\" → \"flour\", \"Eier\" → \"eggs\")\n" +
            "- ingredients[].noteRaw: preparation note in English, after comma or in parentheses (e.g. \"fein gehackt\" → \"finely chopped\")\n" +
            "- ingredients[].parseStatus: one of \"PARSED\", \"AMBIGUOUS\", \"FAILED\"\n" +
            "- ingredients[].confidence: 0.0–1.0 parse confidence, or null\n" +
            "- steps[].text: full step text in English\n" +
            "- steps[].confidence: 0.0–1.0 confidence, or null\n" +
            "- issues[].severity: one of \"info\", \"warning\", \"error\"\n" +
            "- confidence: 0.0–1.0 overall draft confidence\n\n" +
            "Confidence scoring guide (apply per ingredient):\n" +
            "  0.90–1.00: quantity + known unit + clear name, all unambiguous\n" +
            "  0.75–0.89: missing unit (bare count), translated name, or minor ambiguity\n" +
            "  0.50–0.74: quantity unclear, unit guessed, or name ambiguous\n" +
            "  0.00–0.49: multiple fields uncertain; use parseStatus AMBIGUOUS or FAILED\n\n" +
            "Example ingredient parses:\n" +
            "  line: \"2 1/2 cups all-purpose flour, sifted\"\n" +
            "  → originalLine: \"2 1/2 cups all-purpose flour, sifted\", quantityRaw: \"2 1/2\", unitRaw: \"cups\", nameRaw: \"all-purpose flour\", noteRaw: \"sifted\", parseStatus: \"PARSED\", confidence: 0.95\n\n" +
            "  line: \"500 g Mehl\" (German input)\n" +
            "  → originalLine: \"500 g flour\", quantityRaw: \"500\", unitRaw: \"g\", nameRaw: \"flour\", noteRaw: null, parseStatus: \"PARSED\", confidence: 0.88\n\n" +
            "  line: \"2 eggs , lightly whisked\"\n" +
            "  → originalLine: \"2 eggs, lightly whisked\", quantityRaw: \"2\", unitRaw: null, nameRaw: \"eggs\", noteRaw: \"lightly whisked\", parseStatus: \"PARSED\", confidence: 0.82\n\n" +
            "  line: \"some fresh herbs\"\n" +
            "  → originalLine: \"some fresh herbs\", quantityRaw: null, unitRaw: null, nameRaw: \"fresh herbs\", noteRaw: null, parseStatus: \"AMBIGUOUS\", confidence: 0.45\n\n" +
            "Use null for unknown values. Do not invent data.",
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

export async function generateDraftFromText(
  cleanedText: string,
): Promise<DraftGenerationResult> {
  const model = process.env.OPENAI_DRAFT_MODEL ?? "gpt-5-nano";
  const maxOutputTokens = Number(
    process.env.OPENAI_DRAFT_MAX_OUTPUT_TOKENS ?? "7000",
  );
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
    );

    if (!ok) {
      const errorMessage =
        responseData?.error?.message ??
        `OpenAI request failed with status ${status}.`;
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
      ? "OpenAI request timed out after 30s."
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
