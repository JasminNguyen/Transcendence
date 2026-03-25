/**
 * Heuristic fallback parser for recipe text.
 * Used when OPENAI_API_KEY is absent or when AI output cannot be parsed.
 * Detects section headings (ingredients / steps), strips bullets,
 * and does a best-effort ingredient tokenisation (quantity / unit / name).
 * Output confidence is capped at 0.35 — significantly lower than AI-generated drafts.
 */
import {
  DraftIngredient,
  DraftIssue,
  DraftRecipe,
} from "./draftGenerator.types";
import {
  BULLET_RE,
  KNOWN_UNITS,
  SECTION_INGREDIENTS,
  SECTION_STEPS,
  SKIP_LINE_RE,
} from "./draftGenerator.constants";

/**
 * Splits text into non-empty lines, trims whitespace, and removes noise lines
 * matching SKIP_LINE_RE (e.g. "Print", "Cook Mode").
 * @param text Preprocessed recipe text.
 * @returns Filtered array of trimmed, non-empty lines.
 */
function cleanLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !SKIP_LINE_RE.test(line));
}

/**
 * Partitions lines into title, servings, time, ingredients, and steps
 * by detecting section heading patterns (SECTION_INGREDIENTS, SECTION_STEPS).
 * Handles both normal order (ingredients before steps) and reversed order.
 * Falls back to treating all lines after the first as steps when no headings are found.
 * @param text Preprocessed recipe text.
 * @returns Object with title, servings, time as strings (or null), and ingredients/steps as string arrays.
 */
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
      ingredients = lines.slice(ingredientsIdx + 1, stepsIdx);
      steps = lines.slice(stepsIdx + 1);
    } else {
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

/**
 * Parses a single ingredient line into a DraftIngredient structure.
 * Strips bullet characters, then tokenises quantity (leading number),
 * unit (first word if it matches KNOWN_UNITS), and name (remainder).
 * Returns null for header-like lines (ending in ":") or empty lines.
 * @param line A single cleaned ingredient line.
 * @returns Parsed DraftIngredient, or null if the line should be discarded.
 */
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

/**
 * Returns true if the text looks like code or SQL rather than a recipe.
 * Triggers rejection when 3 or more lines match common programming keywords.
 * The threshold of 3 is intentionally conservative to avoid false positives
 * on recipes that happen to contain words like "import" or "class".
 * @param text Preprocessed input text.
 * @returns True if the input should be rejected as non-recipe content.
 */
export function shouldRejectHeuristic(text: string): boolean {
  const codeLines = text
    .split("\n")
    .filter((l) =>
      /^\s*(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|import|export|const |let |var |def |function |class )\b/i.test(
        l
      )
    );
  return codeLines.length >= 3;
}

/**
 * Assembles a DraftRecipe from heuristically parsed input text.
 * Confidence is 0.35 if both ingredients and steps were found, 0.15 otherwise.
 * An optional issue (e.g. OPENAI_KEY_MISSING, OPENAI_PARSE_FAILED) is appended
 * to describe why the heuristic path was taken.
 * @param text Preprocessed recipe text to parse.
 * @param issue Optional issue to append (typically describes the AI failure reason).
 * @returns A DraftRecipe with best-effort parsed content and low confidence score.
 */
export function buildHeuristicDraft(text: string, issue?: DraftIssue): DraftRecipe {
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
    meta: { title, servings, time, descShort: null },
    ingredients: parsedIngredients,
    steps: parsedSteps,
    issues,
    confidence,
  };
}
