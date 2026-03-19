import {
  DraftGenerationResult,
  DraftIngredient,
  DraftIssue,
  DraftRecipe,
} from "./draftGenerator.types";
import { DRAFT_SCHEMA } from "./draftGenerator.schema";
import {
  BULLET_RE,
  KNOWN_UNITS,
  SECTION_INGREDIENTS,
  SECTION_STEPS,
  SKIP_LINE_RE,
} from "./draftGenerator.constants";
import fs from "fs";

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

export function shouldRejectHeuristic(text: string): boolean {
  // Reject if 3+ lines look like code or SQL — conservative to avoid false positives
  const codeLines = text
    .split("\n")
    .filter((l) =>
      /^\s*(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|import|export|const |let |var |def |function |class )\b/i.test(
        l
      )
    );
  return codeLines.length >= 3;
}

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
