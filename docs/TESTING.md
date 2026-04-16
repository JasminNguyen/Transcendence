# Testing Strategy

## Overview

Tests are split into two layers: **integration** (live server + DB) and **unit** (logic only, no server). Both layers run sequentially via a single entry point.

```
make test              # seed DB → start server if needed → test:integration → reseed → test:unit
pnpm run test:all      # same, from inside transcendence_app/
pnpm run test:integration
pnpm run test:unit
pnpm run test:watch    # Jest watch mode (unit or integration by path)
```

`make test` manages the dev DB container: starts it if not already running, and stops it afterward only if it started it. Running `make test` during an active `make dev` session leaves the DB running. The DB is wiped and reseeded at the start to keep IDs deterministic, and reseeded again between integration and unit tests — integration tests (e.g. account deletion) can mutate or remove seeded users.

---

## Integration Tests

**Location:** `transcendence_app/__tests__/integration_test/`

Hit a live Next.js server on `localhost:3000` via `supertest`. Require the DB to be seeded.

| File | Coverage |
|---|---|
| `db.test.ts` | `GET /api/recipes` and `GET /api/users` return non-empty 200 responses |
| `pages.test.ts` | Page routes return correct HTTP status codes; auth-gated routes redirect; login/register flow via API |
| `passwordChange.test.ts` | `POST /api/passwordChange` — creates user, logs in, changes password, verifies old password rejected |

**Assumptions:** seeded users from `prisma/seeds/users.mjs` exist with known credentials. IDs 1–5 are stable because the DB is wiped and reseeded before the run.

---

## Unit Tests

**Location:** `transcendence_app/__tests__/unit_test/`

No server, no DB. Test pure logic in isolation.

### Recipe Pipeline (`recipe/pipeline.test.ts`)

Fixture-based regression suite for the full parse pipeline:
`preprocessRawRecipe` → `streamDraftFromText` → `DraftGenerationResult`.

Fixtures live in `recipe/fixtures/` — 15 `.txt` files covering representative input shapes:

| Fixture | What it tests |
|---|---|
| `01_clean_simple.txt` | Well-formatted English recipe |
| `02_website_scraped.txt` | Scraped HTML/markdown noise |
| `03_german.txt` | Non-English headings (German) |
| `04_french.txt` | Non-English headings (French) |
| `05_unusual_units.txt` | Non-standard units (pinch, dash, …) |
| `06_fractions.txt` | Unicode and ASCII fraction forms |
| `07_no_section_headings.txt` | No "Ingredients:" / "Steps:" headings |
| `08_minimal.txt` | Very sparse input |
| `09_multi_section.txt` | Multiple ingredient sub-sections |
| `10_ocr_messy.txt` | OCR artifacts and mangled headings |
| `11_html_entities.txt` | HTML entities in text |
| `12_not_a_recipe.txt` | Non-recipe text — must be rejected |
| `13_ingredient_list_only.txt` | Ingredient list, no steps |
| `14_mixed_language.txt` | Mixed-language ingredient/step lines |
| `15_long_complex.txt` | Long multi-component recipe |

#### Phase 1 — Heuristic path (no API key)

Runs all 15 fixtures. `OPENAI_API_KEY` is deleted in `beforeAll` to force the heuristic fallback. Verifies the parser does not crash and meets structural minimums (ingredient count, step count, rejected flag). Thresholds are intentionally low for fixtures with non-English or missing headings — the heuristic parser is lossy; that is expected.

Safe for CI with no credentials.

#### Phase 2 — AI path (requires `OPENAI_API_KEY`)

Runs 5 representative fixtures through the real OpenAI API. Skipped automatically when `OPENAI_API_KEY` is not set in the environment. When it runs, verifies higher structural minimums plus `meta.title` not null and `confidence >= 0.5`. Retries up to 2 times per fixture to reduce false negatives from occasional model misclassification.

Per-test timeout: **5 minutes** (covers 2 attempts × 120s pipeline timeout + overhead).

**Do not run Phase 2 in PR CI** — use the dedicated workflow instead (see below).

---

## CI Workflows

### `ci.yml` — runs on every PR and `workflow_dispatch`

1. Start dev stack (`make dev`)
2. Wait for server on port 3000
3. Run `make test` — **without** `OPENAI_API_KEY` (Phase 2 skipped)
4. Typecheck (`pnpm typecheck`)
5. Format check (`pnpm format:check`)
6. Full production build smoke test (`make prod` → wait → `make prod-down`)

This is the primary CI signal. Deterministic — no external network calls.

### `ci-ai.yml` — runs weekly (Monday 04:00 UTC) or via `workflow_dispatch`

Runs `make test` with `OPENAI_API_KEY` injected from secrets. Phase 2 AI tests execute. Use this to catch regressions in the AI parse path without polluting PR CI with flaky network calls.

Trigger manually from the GitHub Actions UI after prompt or schema changes.

---

## Adding Fixtures

1. Add a `.txt` file to `__tests__/unit_test/recipe/fixtures/`.
2. Add a row to the `cases` array in Phase 1 with conservative minimums.
3. Optionally add it to the `aiCases` array in Phase 2 if it exercises AI-specific behaviour (e.g. non-English, OCR).
4. Thresholds: set to what the parser **actually produces**, not what you wish it produced. If the count is below the minimum, first check whether the fixture is sparse before touching the parser.
