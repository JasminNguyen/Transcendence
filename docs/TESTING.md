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

Hit a live Next.js server on `localhost:3000` via `supertest`. Require the DB to be seeded. Run with `--forceExit --runInBand` (sequential, no parallel workers).

| File | Coverage |
|---|---|
| `db.test.ts` | Wipes and reseeds DB; validates recipes and users tables are non-empty |
| `pages.test.ts` | Page routes return correct HTTP status codes; auth-gated routes redirect (307 unauth, 200 auth); login/register flow via API |
| `passwordChange.test.ts` | `POST /api/passwordChange` — creates user, logs in, changes password, verifies old password rejected |
| `recipeImageUpload.test.ts` | `POST/DELETE /api/uploads/recipe` — auth checks, format validation (WEBP/JPEG/PNG), resize to 1024×1024, ownership check, image index validation, file + DB cleanup on delete, imageCount decrement |
| `userDeletion.test.ts` | `DELETE /api/users/me` — auth check, password verification, cascade deletion of recipes/images, session invalidation |
| `avatarUpload.test.ts` | `POST /api/uploads/avatar` — auth check, file presence, MIME type validation, storage key generation |
| `getAvatar.test.ts` | `GET /api/getAvatar` — auth check, 404 for missing asset/file, correct Content-Type, file delivery |
| `profileAvatarUrl.test.ts` | `PATCH /api/profile` (avatarUrl field) — path traversal prevention, storage key validation, asset record creation |
| `monitoring.test.ts` | `GET /api/health` (status, DB connection, uptime) and `GET /api/metrics` (Prometheus format, Node.js runtime + custom business metrics) |

**Assumptions:** seeded users from `prisma/seeds/users.mjs` exist with known credentials. IDs 1–5 are stable because the DB is wiped and reseeded before the run.

---

## Unit Tests

**Location:** `transcendence_app/__tests__/unit_test/`

No server, no DB. Test pure logic in isolation.

### Sanity (`hello_world.test.ts`)

Basic arithmetic assertion — confirms Jest is wired up correctly.

### Recipe Pipeline (`recipe/pipeline.test.ts`)

Fixture-based regression suite for the full parse pipeline:
`preprocessRawRecipe` → `streamDraftFromText` → `DraftGenerationResult`.

Fixtures live in `recipe/fixtures/` — 16 `.txt` files covering representative input shapes:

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
| `16_*` | Additional regression fixture |

#### Phase 1 — Heuristic path (no API key)

Runs all fixtures. `OPENAI_API_KEY` is deleted in `beforeAll` to force the heuristic fallback. Verifies the parser does not crash and meets structural minimums (ingredient count, step count, rejected flag). Thresholds are intentionally low for fixtures with non-English or missing headings — the heuristic parser is lossy; that is expected.

Safe for CI with no credentials.

#### Phase 2 — AI path (requires `OPENAI_API_KEY`)

Runs 5 representative fixtures through the real OpenAI API. Skipped automatically when `OPENAI_API_KEY` is not set. Verifies higher structural minimums plus `meta.title` not null and `confidence >= 0.5`. Retries up to 2 times per fixture to reduce false negatives from occasional model misclassification.

Per-test timeout: **5 minutes** (covers 2 attempts × 120s pipeline timeout + overhead).

**Do not run Phase 2 in PR CI** — use the dedicated workflow instead (see below).

### API Endpoint Unit Tests (`api/`)

These test handler logic in isolation using mocked Prisma and MSW — no live server or DB.

| File | Coverage |
|---|---|
| `GET_recipe.test.ts` | `GET /api/recipes` — field selection, where conditions, pagination, ordering, joined-table filters, case-insensitive filtering, invalid field validation |
| `like_recipe.test.ts` | `POST/DELETE /api/recipes/[id]/like` — auth checks, like/unlike idempotency, `GET /api/recipes/likes`, `likedOnly` filter, 404/400 error handling |
| `myPreference_recipe.test.ts` | `GET /api/recipes?myPreferenceOnly=true` — dietary preference filtering, filter precedence, empty preference, unauthenticated access |
| `verify_email.test.ts` | `GET /api/verify-email` — token validation (missing/invalid/expired), hash verification, DB transaction atomicity, redirect behavior |
| `verify_email_resend.test.ts` | `POST /api/verify-email/resend` — email enumeration prevention, already-verified handling, token generation and hashing, email normalization |

### Query Builder Helpers (`api/helper/`)

| File | Coverage |
|---|---|
| `buildWhere.test.ts` | Parses `where_field_operator=value` query params; multiple conditions on same field; operator support (equals, gt, lte, contains); empty params |
| `buildSelect.test.ts` | Field selection parsing; empty field handling |
| `buildRecipeQuery.test.ts` | Query string construction; `likedOnly` flag behavior; parameter combinations |
| `gettersRecipe.test.ts` | Prisma query builder wrapper; field projection; WHERE conditions; DB connectivity |

---

## CI Workflows

### `ci.yml` — runs on every PR and `workflow_dispatch`

1. Checkout + Node 20.19 + Corepack (pnpm)
2. Create `.env` from `.env.example`
3. Start dev stack (`make dev &`)
4. Wait up to 2 minutes for server on port 3000
5. Run `make test` — **without** `OPENAI_API_KEY` (Phase 2 skipped)
6. Typecheck (`pnpm typecheck`)
7. Format check (`pnpm format:check`)
8. `make fclean` (always runs, even on failure)
9. Production build smoke test (`make prod` → wait for `:8443` → `make prod-down`)

This is the primary CI signal. Deterministic — no external network calls.

### `ci-ai.yml` — runs weekly (Monday 04:00 UTC) or via `workflow_dispatch`

1. Checkout + Node 20.19 + Corepack
2. Start dev stack (`make dev &`)
3. Wait up to 2 minutes for server on port 3000
4. Run `make test` with `OPENAI_API_KEY` injected from secrets — Phase 2 AI tests execute
5. `make fclean` (always runs)

Use this to catch regressions in the AI parse path without polluting PR CI with flaky network calls. Trigger manually from GitHub Actions after prompt or schema changes.

---

## Adding Fixtures

1. Add a `.txt` file to `__tests__/unit_test/recipe/fixtures/`.
2. Add a row to the `cases` array in Phase 1 with conservative minimums.
3. Optionally add it to the `aiCases` array in Phase 2 if it exercises AI-specific behaviour (e.g. non-English, OCR).
4. Thresholds: set to what the parser **actually produces**, not what you wish it produced. If the count is below the minimum, first check whether the fixture is sparse before touching the parser.
