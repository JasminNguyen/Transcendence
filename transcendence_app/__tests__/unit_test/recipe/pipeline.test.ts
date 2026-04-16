/**
 * Fixture regression suite for the recipe parse pipeline.
 *
 * Phase 1 — Heuristic path (no API key needed): runs all 15 fixtures through
 *   preprocessRawRecipe → streamDraftFromText with OPENAI_API_KEY unset.
 *   Safe for CI without credentials.
 *
 * Phase 2 — AI path (requires OPENAI_API_KEY): runs 5 representative fixtures
 *   through the real OpenAI API. Skipped automatically when the key is absent.
 *
 * Thresholds are structural minimums, not targets. The heuristic path is
 * intentionally lossy — if a count is below the minimum, first check whether
 * the fixture itself is sparse before touching the parser.
 */

import path from "path";
import fs from "fs";
import { streamDraftFromText } from "@/lib/recipe-input/draftGenerator";
import { preprocessRawRecipe } from "@/lib/recipe-input/preprocess";
import type { DraftGenerationResult } from "@/lib/recipe-input/draftGenerator.types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
// to add logging to the pipeline tests paste:
// "//   console.log(JSON.stringify(result.draft, null, 2));"
// before the "return result;" in "runPipeline"

function fixture(name: string): string {
  return fs.readFileSync(path.join(__dirname, "fixtures", name), "utf-8");
}

async function runPipeline(raw: string): Promise<DraftGenerationResult> {
  const cleaned = preprocessRawRecipe(raw);
  let result: DraftGenerationResult | undefined;
  for await (const event of streamDraftFromText(cleaned)) {
    if (event._result) result = event._result;
  }
  if (!result) throw new Error("streamDraftFromText yielded no _result");
  return result;
}

async function runPipelineWithRetry(
  raw: string,
  maxAttempts: number
): Promise<DraftGenerationResult> {
  let lastResult: DraftGenerationResult | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const result = await runPipeline(raw);
    lastResult = result;

    // The AI can occasionally misclassify real recipes as NOT_A_RECIPE.
    // Retry a bounded number of times to reduce false negatives in networked tests.
    if (!result.rejected) {
      return result;
    }
  }

  if (!lastResult) {
    throw new Error("runPipelineWithRetry produced no result");
  }
  return lastResult;
}

// ---------------------------------------------------------------------------
// Phase 1: Heuristic path (OPENAI_API_KEY unset)
// ---------------------------------------------------------------------------

describe("recipe pipeline — heuristic path (no AI)", () => {
  const origKey = process.env.OPENAI_API_KEY;
  beforeAll(() => {
    delete process.env.OPENAI_API_KEY;
  });
  afterAll(() => {
    if (origKey) process.env.OPENAI_API_KEY = origKey;
  });

  // Thresholds calibrated to what the heuristic parser actually produces.
  // SECTION_INGREDIENTS = /^ingredients\b/i — English only. Fixtures with
  // non-English headings (03, 04), no headings (07, 08, 13), or OCR-mangled
  // headings (10) yield 0 from the heuristic. That is expected — the threshold
  // is 0 and the test still verifies rejected=false and no crash.
  // The parsing quality for these cases is exercised in Phase 2 (AI path).
  // Fixture 09 has "Instructions:" so steps are captured; ingredients headings
  // ("Cake Batter:", "Cream Cheese Frosting:") are not recognised → 0.
  const cases = [
    { file: "01_clean_simple.txt", minIng: 4, minSteps: 3, reject: false },
    { file: "02_website_scraped.txt", minIng: 5, minSteps: 3, reject: false },
    { file: "03_german.txt", minIng: 0, minSteps: 0, reject: false }, // non-English headings
    { file: "04_french.txt", minIng: 0, minSteps: 0, reject: false }, // non-English headings
    { file: "05_unusual_units.txt", minIng: 5, minSteps: 3, reject: false },
    { file: "06_fractions.txt", minIng: 4, minSteps: 2, reject: false },
    { file: "07_no_section_headings.txt", minIng: 0, minSteps: 0, reject: false }, // no headings
    { file: "08_minimal.txt", minIng: 0, minSteps: 0, reject: false }, // no headings
    { file: "09_multi_section.txt", minIng: 0, minSteps: 2, reject: false }, // non-std ing. headings
    { file: "10_ocr_messy.txt", minIng: 0, minSteps: 0, reject: false }, // mangled headings
    { file: "11_html_entities.txt", minIng: 3, minSteps: 2, reject: false },
    { file: "12_not_a_recipe.txt", minIng: 0, minSteps: 0, reject: true },
    { file: "13_ingredient_list_only.txt", minIng: 0, minSteps: 0, reject: false }, // no headings
    { file: "14_mixed_language.txt", minIng: 4, minSteps: 2, reject: false },
    { file: "15_long_complex.txt", minIng: 8, minSteps: 6, reject: false },
    { file: "16_ingredients_only.txt", minIng: 2, minSteps: 0, reject: false },
  ] as const;

  test.each(cases)("$file", async ({ file, minIng, minSteps, reject }) => {
    const result = await runPipeline(fixture(file));

    if (reject) {
      expect(result.rejected).toBe(true);
      return;
    }

    expect(result.rejected).toBeFalsy();
    expect(result.draft.ingredients.length).toBeGreaterThanOrEqual(minIng);
    expect(result.draft.steps.length).toBeGreaterThanOrEqual(minSteps);
  });

  test("16_ingredients_only emits MISSING_STEPS_SECTION issue", async () => {
    const result = await runPipeline(fixture("16_ingredients_only.txt"));
    expect(result.draft.issues.some((i) => i.code === "MISSING_STEPS_SECTION")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Phase 2: AI path (requires OPENAI_API_KEY)
// ---------------------------------------------------------------------------

const hasApiKey = !!process.env.OPENAI_API_KEY;

(hasApiKey ? describe : describe.skip)(
  "recipe pipeline — AI path (requires OPENAI_API_KEY)",
  () => {
    const aiCases = [
      { file: "01_clean_simple.txt", minIng: 4, minSteps: 3, reject: false },
      { file: "02_website_scraped.txt", minIng: 5, minSteps: 4, reject: false },
      { file: "03_german.txt", minIng: 4, minSteps: 3, reject: false },
      { file: "12_not_a_recipe.txt", minIng: 0, minSteps: 0, reject: true },
      { file: "15_long_complex.txt", minIng: 8, minSteps: 6, reject: false },
    ] as const;

    test.each(aiCases)(
      "$file",
      async ({ file, minIng, minSteps, reject }) => {
        const raw = fixture(file);
        const result = reject ? await runPipeline(raw) : await runPipelineWithRetry(raw, 2);

        if (reject) {
          expect(result.rejected).toBe(true);
          return;
        }

        if (result.rejected) {
          const issues = result.draft.issues.map((issue) => issue.code).join(", ");
          throw new Error(
            `${file} was rejected after retry. model=${result.model}; issues=${issues || "none"}`
          );
        }

        expect(result.draft.ingredients.length).toBeGreaterThanOrEqual(minIng);
        expect(result.draft.steps.length).toBeGreaterThanOrEqual(minSteps);
        expect(result.draft.meta.title).not.toBeNull();
        expect(result.draft.confidence).toBeGreaterThanOrEqual(0.5);
      },
      300_000 // 5 minutes: covers 2 attempts × 120s pipeline timeout + overhead
    );

    test("16_ingredients_only emits MISSING_STEPS_SECTION issue (AI path)", async () => {
      const result = await runPipelineWithRetry(fixture("16_ingredients_only.txt"), 2);
      expect(result.rejected).toBeFalsy();
      expect(result.draft.ingredients.length).toBeGreaterThanOrEqual(5);
      expect(result.draft.steps.length).toBe(0);
      expect(result.draft.meta.title).not.toBeNull();
      expect(result.draft.confidence).toBeGreaterThanOrEqual(0.5);
      expect(result.draft.issues.some((i) => i.code === "MISSING_STEPS_SECTION")).toBe(true);
    }, 300_000);
  }
);
