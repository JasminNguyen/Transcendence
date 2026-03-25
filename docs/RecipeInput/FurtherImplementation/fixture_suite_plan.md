# Fixture Regression Suite — Implementation Plan

**Status:** PLANNED (2026-03-25)
**Target:** `__tests__/unit_test/recipe/pipeline.test.ts` + fixture files
**Goal:** Run 10–15 recipe fixtures through the parse pipeline; assert structural minimums; catch regressions early.

---

## Strategy

Two-phase approach:

**Phase 1 — Heuristic path (unit tests, no API key needed)**
Run all fixtures through `generateDraftFromText` with `OPENAI_API_KEY` unset — this forces the heuristic fallback path. Tests run in CI without credentials. Covers: preprocessor, heuristic parser, rejection logic.

**Phase 2 — AI path (integration tests, requires API key)**
Run a select subset (5–6 fixtures) through the real OpenAI API. Skip unless `OPENAI_API_KEY` is set. No recorded responses — just structural minimums. Catches prompt regressions.

---

## Fixture List

All fixtures live in `__tests__/unit_test/recipe/fixtures/` as `.txt` files.

| # | File | Type | Expected: min ingredients | Expected: min steps | Should reject? |
|---|---|---|---|---|---|
| 01 | `clean_simple.txt` | Clean paste, English | 4 | 3 | no |
| 02 | `website_scraped.txt` | Copy-pasted from recipe blog (nav text, print button artifacts, ads text) | 5 | 4 | no |
| 03 | `german.txt` | German recipe, clean | 4 | 3 | no |
| 04 | `french.txt` | French recipe, clean | 4 | 2 | no |
| 05 | `unusual_units.txt` | English recipe with cups, tablespoons, pinch, dash | 5 | 3 | no |
| 06 | `fractions.txt` | Recipe using unicode fractions (½ cup, ¾ tsp) and slash fractions (1/3) | 4 | 2 | no |
| 07 | `no_section_headings.txt` | Ingredients and steps run together, no headers | 3 | 2 | no |
| 08 | `minimal.txt` | Very short recipe: 3 ingredients, 2 steps | 2 | 1 | no |
| 09 | `multi_section.txt` | Two component recipe (e.g. cake batter + frosting), labelled sections | 6 | 4 | no |
| 10 | `ocr_messy.txt` | OCR-style artifacts: extra spaces, hyphenation, random line breaks mid-sentence | 3 | 2 | no |
| 11 | `html_entities.txt` | Text with `&amp;`, `&lt;`, `&frac12;`, `&#189;` from HTML copy-paste | 3 | 2 | no |
| 12 | `not_a_recipe.txt` | Newspaper article, no ingredients/steps | 0 | 0 | yes |
| 13 | `ingredient_list_only.txt` | Shopping list format — ingredients without steps | 3 | 0 | no* |
| 14 | `mixed_language.txt` | English instructions, German ingredient names | 4 | 2 | no |
| 15 | `long_complex.txt` | Full dinner recipe: 10+ ingredients, 8+ steps, timing notes | 8 | 6 | no |

*`ingredient_list_only` should NOT be rejected (it is food content), but step count may be 0.

---

## File Structure

```
transcendence_app/
  __tests__/
    unit_test/
      recipe/
        pipeline.test.ts          ← main test file
        fixtures/
          01_clean_simple.txt
          02_website_scraped.txt
          03_german.txt
          04_french.txt
          05_unusual_units.txt
          06_fractions.txt
          07_no_section_headings.txt
          08_minimal.txt
          09_multi_section.txt
          10_ocr_messy.txt
          11_html_entities.txt
          12_not_a_recipe.txt
          13_ingredient_list_only.txt
          14_mixed_language.txt
          15_long_complex.txt
```

No mock response directory needed — heuristic path tests don't call OpenAI.

---

## Test File: `pipeline.test.ts`

### Setup

```ts
import path from "path";
import fs from "fs";
import { generateDraftFromText } from "@/lib/recipe/draftGenerator";

// Point away from DB / OpenAI for heuristic-path tests
// generateDraftFromText falls back to heuristic when OPENAI_API_KEY is unset

function fixture(name: string): string {
  return fs.readFileSync(
    path.join(__dirname, "fixtures", name),
    "utf-8"
  );
}
```

### Phase 1: Heuristic path

```ts
describe("recipe pipeline — heuristic path (no AI)", () => {
  // Temporarily unset API key for all tests in this block
  const origKey = process.env.OPENAI_API_KEY;
  beforeAll(() => { delete process.env.OPENAI_API_KEY; });
  afterAll(() => { process.env.OPENAI_API_KEY = origKey; });

  const cases = [
    { file: "01_clean_simple.txt",          minIng: 4, minSteps: 3, reject: false },
    { file: "02_website_scraped.txt",        minIng: 5, minSteps: 4, reject: false },
    { file: "03_german.txt",                 minIng: 4, minSteps: 3, reject: false },
    { file: "04_french.txt",                 minIng: 4, minSteps: 2, reject: false },
    { file: "05_unusual_units.txt",          minIng: 5, minSteps: 3, reject: false },
    { file: "06_fractions.txt",              minIng: 4, minSteps: 2, reject: false },
    { file: "07_no_section_headings.txt",    minIng: 3, minSteps: 2, reject: false },
    { file: "08_minimal.txt",                minIng: 2, minSteps: 1, reject: false },
    { file: "09_multi_section.txt",          minIng: 6, minSteps: 4, reject: false },
    { file: "10_ocr_messy.txt",              minIng: 3, minSteps: 2, reject: false },
    { file: "11_html_entities.txt",          minIng: 3, minSteps: 2, reject: false },
    { file: "12_not_a_recipe.txt",           minIng: 0, minSteps: 0, reject: true  },
    { file: "13_ingredient_list_only.txt",   minIng: 3, minSteps: 0, reject: false },
    { file: "14_mixed_language.txt",         minIng: 4, minSteps: 2, reject: false },
    { file: "15_long_complex.txt",           minIng: 8, minSteps: 6, reject: false },
  ] as const;

  test.each(cases)("$file", async ({ file, minIng, minSteps, reject }) => {
    const text = fixture(file);
    const result = await generateDraftFromText(text);

    if (reject) {
      expect(result.rejected).toBe(true);
      return;
    }

    expect(result.rejected).toBeFalsy();
    expect(result.draft.ingredients.length).toBeGreaterThanOrEqual(minIng);
    expect(result.draft.steps.length).toBeGreaterThanOrEqual(minSteps);
  });
});
```

### Phase 2: AI path (integration, conditional)

```ts
const hasApiKey = !!process.env.OPENAI_API_KEY;

(hasApiKey ? describe : describe.skip)(
  "recipe pipeline — AI path (requires OPENAI_API_KEY)",
  () => {
    // Higher thresholds: AI parser should outperform heuristic
    const aiCases = [
      { file: "01_clean_simple.txt",    minIng: 4, minSteps: 3, reject: false },
      { file: "02_website_scraped.txt", minIng: 5, minSteps: 4, reject: false },
      { file: "03_german.txt",          minIng: 4, minSteps: 3, reject: false },
      { file: "12_not_a_recipe.txt",    minIng: 0, minSteps: 0, reject: true  },
      { file: "15_long_complex.txt",    minIng: 8, minSteps: 6, reject: false },
    ] as const;

    test.each(aiCases)("$file", async ({ file, minIng, minSteps, reject }) => {
      const text = fixture(file);
      const result = await generateDraftFromText(text);

      if (reject) {
        expect(result.rejected).toBe(true);
        return;
      }

      expect(result.rejected).toBeFalsy();
      expect(result.draft.ingredients.length).toBeGreaterThanOrEqual(minIng);
      expect(result.draft.steps.length).toBeGreaterThanOrEqual(minSteps);
      expect(result.draft.meta.title).not.toBeNull();
      expect(result.draft.confidence).toBeGreaterThanOrEqual(0.5);
    }, 30_000); // 30s timeout for real API calls
  }
);
```

---

## Fixture Content Guidelines

Write fixtures as realistic as possible. Each one should test a specific failure mode that has occurred or is plausible.

### 01 — `clean_simple.txt`
A cleanly typed recipe: title line, blank line, "Ingredients:" section, blank line, "Instructions:" section. No noise. Baseline.

### 02 — `website_scraped.txt`
Copy-paste a recipe from a food blog. Include: site name/nav at top, "Print" button text, cookie banner text, "You might also like" sidebar noise, ads. The recipe content should be buried in the middle. This is the real-world worst case for the preprocessor.

### 03 — `german.txt`
A recipe in German. Common ingredients (Mehl, Eier, Salz, Butter, Milch). Steps in German. Tests that the model outputs English (as required by prompt) and that heuristic parser doesn't choke on German section headings (Zutaten:, Zubereitung:).

### 04 — `french.txt`
French recipe. Similar to German case. Tests: Ingrédients:, Préparation:.

### 05 — `unusual_units.txt`
English recipe using: `cups`, `tablespoons`, `teaspoons`, `pinch of`, `dash of`, `a handful of`. Tests `resolveUnit` and heuristic unit parsing.

### 06 — `fractions.txt`
Use: `½ cup`, `¾ tsp`, `2½ cups`, `1/3 cup`, `3/4 tbsp`. Preprocessor should normalize unicode fractions before parsing.

### 07 — `no_section_headings.txt`
No "Ingredients:" or "Steps:" headers. Ingredient list runs directly into steps. Heuristic parser uses bullet detection and line length heuristics.

### 08 — `minimal.txt`
Very short: 3 ingredients (quantity + name only), 2 steps (one sentence each). No title line.

### 09 — `multi_section.txt`
Two labeled component sections, e.g.:
```
Batter
- 200g flour
- 2 eggs

Frosting
- 100g cream cheese
- 50g sugar

Instructions
1. Mix batter ingredients.
2. Bake 30 min.
3. Spread frosting.
```
Tests that ingredients from both sections are captured.

### 10 — `ocr_messy.txt`
OCR artifacts: mid-word hyphenation (`but-\nter`), doubled spaces, stray characters, numbers in wrong positions. Tests preprocessor normalization.

### 11 — `html_entities.txt`
Contains: `&amp;`, `&lt;`, `&gt;`, `&frac12;`, `&#189;`, `&nbsp;`. Tests HTML entity stripping in preprocessor.

### 12 — `not_a_recipe.txt`
A news article or blog post about food. No ingredient list, no step-by-step instructions. Should trigger `NOT_A_RECIPE` rejection.

### 13 — `ingredient_list_only.txt`
Shopping list format: one ingredient per line, quantities. No cooking instructions. Should NOT be rejected (food content) but step count will be 0.

### 14 — `mixed_language.txt`
English instructions with German ingredient names inline: "Add 200g Mehl and 3 Eier to the bowl."

### 15 — `long_complex.txt`
Full dinner recipe. 10–12 ingredients, 8–10 steps, notes about timing, temperature, serving suggestions. Tests that longer recipes don't hit token limits or get truncated.

---

## Running the Suite

```bash
# Phase 1 only (no API key needed)
pnpm run test:unit -- recipe/pipeline

# Phase 2 (requires key)
OPENAI_API_KEY=sk-... pnpm run test:unit -- recipe/pipeline
```

---

## Threshold Calibration

Run fixtures through heuristic path first. If actual counts are below expected minimums, either:
- Adjust the minimum (if the fixture itself is sparse), or
- Fix the parser (if it's clearly under-extracting)

Document the baseline in a comment above the `cases` array after first run.

---

## Out of Scope

- Snapshot testing of exact draft JSON (too brittle; structure evolves)
- Testing `resolveUnit` lookup directly (it has its own unit tests elsewhere)
- Performance benchmarking
