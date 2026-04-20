# Database Schema

## Overview

The schema covers two primary domains: **user/social** (accounts, auth, sessions, friendships) and the **recipe pipeline** (ingestion, AI drafting, structured recipes).

The recipe pipeline is split into two phases: *ingestion* — raw user input (`RawInput`) is deduplicated by SHA-256 hash and processed into an AI-generated draft (`RecipeDraft`) — and *publication*, where a draft is promoted into a structured `Recipe` with normalized ingredients, steps, and units.

Key design decisions:

- **Ingredient and unit catalogues are global**, not user-scoped. `Ingredient`, `Unit`, and `IngredientCategory` are shared across all recipes to enable future aggregation and search.
- **Unit display is rule-driven.** `PreferredUnit` holds ordered threshold rules that convert stored base-unit quantities into human-readable display units (e.g. `10 ml → 2 tsp`).
- **Friendships use a mirrored pair pattern** — both directions are stored explicitly to simplify query logic.
- **Delete semantics are explicit throughout**: cascades are narrow (child rows only), `Restrict` protects shared catalogue data, and `SetNull` preserves history where losing the FK is acceptable.
- **PKs are mixed**: `CUID` for user-facing pipeline models (`RawInput`, `RecipeDraft`, `User`), auto-increment `Int` for catalogues and join tables.
- **PostgreSQL `Json` columns are used deliberately in the AI pipeline** to store data whose structure is owned by the model layer, not the database schema. `RecipeDraft.draft` holds the full structured AI output; `RecipeDraft.issues` holds model-returned warnings; `RecipeDraft.providerResponseMeta` captures raw provider metadata (token counts, finish reason). `Recipe.ingredientsRaw` preserves the unprocessed AI snapshot for debugging and reprocessing. These fields are intentionally untyped at the DB level — validation and typing happen in application code.

## Entity Relationship Summary

| Model | Purpose |
|-------|---------|
| `User` | Core user account with auth, 2FA, profile, and social data |
| `Session` | Session tokens (including temporary 2FA sessions) |
| `EmailVerificationToken` | Email verification flow |
| `RecoveryCode` | 2FA backup recovery codes |
| `Friendship` | Accepted friendships (mirrored pair pattern) |
| `FriendRequest` | Open/pending friend requests |
| `Recipe` | User-created recipes with metadata and relations |
| `RecipeIngredient` | Recipe–ingredient join with quantity, unit, and notes |
| `RecipeStep` | Ordered cooking steps (0-indexed position) |
| `RawInput` | Raw recipe text input (paste / OCR / URL) with hash deduplication |
| `RecipeDraft` | AI-generated recipe drafts with model metadata and status |
| `Ingredient` | Master ingredient catalogue (globally unique names) |
| `IngredientCategory` | Ingredient grouping with preferred unit dimension |
| `Unit` | Measurement units with conversion factors and aliases |
| `PreferredUnit` | Display unit selection rules per quantity range and dimension |
| `Asset` | Uploaded images (avatars, recipe photos) |
| `Dietary` | Dietary preference tags (vegan, gluten-free, …) |

## Core Models

### User

> TODO (jasnguye): document User model fields (auth state, 2FA flags, profile fields, social data)

### Authentication

> TODO (jasnguye): document auth model fields

#### Session

> TODO (jasnguye): document Session fields (token, expiry, temp2FA flag)

#### EmailVerificationToken

> TODO (jasnguye): document EmailVerificationToken fields

#### RecoveryCode

> TODO (jasnguye): document RecoveryCode fields

### Social

> TODO (mstracke): document social models

#### Friendship

> TODO (mstracke): document Friendship fields (mirrored pair pattern)

#### FriendRequest

> TODO (mstracke): document FriendRequest fields (status, sender, receiver)

### Recipe Pipeline

The recipe pipeline covers two phases: ingestion (raw text → AI draft) and publication (draft → structured recipe). All models here were designed by Markus W.

#### Recipe

Core recipe record. Owned by a `User` (`authorId`). Holds metadata and relations to all structured content.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `name` | `String` | Recipe title |
| `authorId` | `String` | FK → `User.id`; `onDelete: Restrict` (user cannot be deleted while they own recipes) |
| `desc` | `String?` | Long description |
| `descShort` | `String?` | Short teaser shown in browse views |
| `ingredientsRaw` | `Json?` | Unprocessed AI output snapshot; kept for debugging and re-processing |
| `servings` | `Int?` | Serving count |
| `imageCount` | `Int?` | Tracks number of linked `Asset` images |
| `dietaries` | `Dietary[]` | M:N relation via implicit join table |
| `likedBy` | `User[]` | M:N relation via implicit join table |
| `images` | `Asset[]` | 1:N linked image assets |

#### RecipeIngredient

Join table between `Recipe` and `Ingredient`. Stores per-recipe quantity, unit, and presentation data.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `recipeId` | `Int` | FK → `Recipe.id`; `onDelete: Cascade` |
| `ingredientId` | `Int` | FK → `Ingredient.id`; `onDelete: Restrict` |
| `quantity` | `Decimal(10,3)?` | Numeric amount; `null` for "to taste" or unstructured entries |
| `unitId` | `Int?` | FK → `Unit.id`; `onDelete: SetNull` (unit deletion does not remove the row) |
| `note` | `String?` | Preparation note, e.g. `"finely chopped"` |
| `position` | `Int?` | Display order within the recipe |

Constraints: unique on `(recipeId, ingredientId)`; indexes on both FKs.

#### RecipeStep

Ordered cooking steps for a recipe. Position is 0-indexed and set at insertion time.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `recipeId` | `Int` | FK → `Recipe.id`; `onDelete: Cascade` |
| `position` | `Int` | 0-indexed step order |
| `text` | `Text` | Full step instruction |

Compound index on `(recipeId, position)` for efficient ordered reads.

#### RawInput

Stores the original user-submitted text before AI processing. Deduplication is hash-based: a SHA-256 hash of the cleaned text prevents redundant API calls for identical inputs.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `String` | CUID PK |
| `sourceType` | `RawInputSourceType` | `PASTE`, `OCR`, or `URL` |
| `rawText` | `Text` | Original text as submitted |
| `cleanedText` | `Text?` | HTML-stripped, fraction-normalised, whitespace-cleaned version |
| `hash` | `VarChar(64)?` | SHA-256 of cleaned text; used for deduplication lookup |
| `createdById` | `String?` | FK → `User.id`; `onDelete: SetNull` (preserved after user deletion) |

One `RawInput` can produce multiple `RecipeDraft` rows (retries, model experiments).

#### RecipeDraft

AI-generated structured draft produced from a `RawInput`. Captures the full model response including metadata for auditing and debugging.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `String` | CUID PK |
| `rawInputId` | `String` | FK → `RawInput.id`; `onDelete: Cascade` |
| `draft` | `Json?` | Structured recipe output (title, ingredients, steps, warnings) |
| `confidence` | `Float?` | Deprecated; retained for schema compatibility |
| `issues` | `Json?` | Structured warnings returned by the model (e.g. ambiguous quantities) |
| `status` | `DraftStatus` | `GENERATING` → `COMPLETE` or `FAILED` |
| `model` | `String` | Model ID used for this generation |
| `promptVersion` | `String` | Prompt version string for reproducibility |
| `providerResponseMeta` | `Json?` | Raw provider metadata (tokens used, finish reason, etc.) |

### Supporting Lookups

These tables form the ingredient and unit catalogue. They are shared across all recipes and are not user-scoped.

#### Ingredient

Master catalogue of known ingredients. Names are globally unique. Ingredients are never deleted if in use (Restrict on `RecipeIngredient`).

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `name` | `String` | Unique ingredient name |
| `categoryId` | `Int?` | FK → `IngredientCategory.id`; `onDelete: SetNull` |

#### IngredientCategory

Groups ingredients and declares which measurement dimension is standard for that group. Used by the unit resolution logic to suggest or validate units.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `name` | `String` | Unique category name, e.g. `"Spice"`, `"Meat"` |
| `preferredDimension` | `UnitDimension` | Drives unit suggestion and scaling display logic |

#### Unit

Every measurement unit accepted as input or stored. Conversion to a dimension base unit is stored as `toBase` (grams for WEIGHT, ml for VOLUME). COUNT and UNSTRUCTURED units have no numeric base.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `symbol` | `String` | Unique canonical abbreviation, e.g. `"g"`, `"tsp"` |
| `name` | `String` | Unique full name, e.g. `"gram"`, `"teaspoon"` |
| `dimension` | `UnitDimension` | `WEIGHT`, `VOLUME`, `COUNT`, or `UNSTRUCTURED` |
| `toBase` | `Float?` | Multiplier to base unit; `null` for COUNT / UNSTRUCTURED |
| `aliases` | `String[]` | Accepted input variants, e.g. `["gram","grams","gr"]` |

#### PreferredUnit

Rules for selecting the display unit given a quantity and dimension. Evaluated in `position ASC` order; first matching row wins. This lets the UI show `"2 tsp"` instead of `"10 ml"` and `"1.2 kg"` instead of `"1200 g"`.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `Int` | Auto-increment PK |
| `dimension` | `UnitDimension` | Which dimension this rule applies to |
| `unitId` | `Int` | FK → `Unit.id`; `onDelete: Restrict` |
| `thresholdMin` | `Float?` | Apply when base-unit quantity ≥ this value |
| `thresholdMax` | `Float?` | Apply when base-unit quantity < this value |
| `position` | `Int` | Evaluation order within the dimension |

Index on `(dimension, position)` for ordered rule lookup.

**Example rule chain for VOLUME:**

| position | thresholdMax | unit |
|----------|-------------|------|
| 1 | 15 | tsp |
| 2 | 60 | tbsp |
| 3 | 1000 | ml |
| 4 | ∞ | l |

#### Dietary

> TODO (tdeliot, jasnguye): document Dietary fields (used for recipe tags and user preferences)

### Assets

## Key Relationships

**Notation**

| Symbol | Meaning |
|--------|---------|
| `\|\|` | exactly one |
| `o\|` | zero or one |
| `o{` | zero or many |
| `\|{` | one or many |

```mermaid
erDiagram
    User ||--o{ Recipe : "authors"
    User ||--o{ RawInput : "submits"
    User }o--o{ Recipe : "likes"

    Recipe ||--o{ RecipeIngredient : "has"
    Recipe ||--o{ RecipeStep : "has"
    Recipe ||--o{ Asset : "has"
    Recipe }o--o{ Dietary : "tagged with"

    RecipeIngredient }o--|| Ingredient : "uses"
    RecipeIngredient }o--o| Unit : "measured in"

    Ingredient }o--o| IngredientCategory : "belongs to"

    Unit ||--o{ PreferredUnit : "used by"

    RawInput ||--o{ RecipeDraft : "produces"
```

**Delete semantics summary (recipe pipeline):**

| Delete | Effect |
|--------|--------|
| `Recipe` deleted | `RecipeIngredient`, `RecipeStep` cascade |
| `User` deleted | Recipes blocked (Restrict) — must delete recipes first |
| `RawInput` deleted | `RecipeDraft` rows cascade |
| `Unit` deleted | `RecipeIngredient.unitId` set null; `PreferredUnit` blocked (Restrict) |
| `IngredientCategory` deleted | `Ingredient.categoryId` set null |
| `Ingredient` deleted | Blocked if referenced by any `RecipeIngredient` (Restrict) |

## Enums

| Enum | Values | Used by |
|------|--------|---------|
| `AssetKind` | `AVATAR`, `RECIPE_IMAGE` | `Asset` |
| `RawInputSourceType` | `PASTE`, `OCR`, `URL` | `RawInput` |
| `DraftStatus` | `GENERATING`, `COMPLETE`, `FAILED` | `RecipeDraft` |
| `UnitDimension` | `WEIGHT`, `VOLUME`, `COUNT`, `UNSTRUCTURED` | `Unit`, `IngredientCategory`, `PreferredUnit` |

## Migration Strategy

### Tooling

Migrations are managed by Prisma Migrate. Never edit the database schema manually — all changes go through `schema.prisma`.

- **Development:** `prisma migrate dev` — generates a new migration, applies it, and regenerates the client.
- **Production:** `prisma migrate deploy` — applies pending migrations only; does not generate new ones.

### Naming Conventions

Prisma generates the timestamp prefix automatically (`YYYYMMDDHHmmss`). You supply the suffix when prompted:

- Use `snake_case`
- Describe the **change**, not the table: `add_recipe_slug`, `drop_legacy_status_enum`, `rename_asset_kind`
- Avoid generic names like `update`, `fix`, or `changes` — they carry no meaning in `git log`

**Examples:**

| Good | Avoid |
|------|-------|
| `add_recipe_slug` | `update_recipe` |
| `drop_legacy_status_enum` | `fix_enum` |
| `rename_asset_kind_to_type` | `asset_changes` |

### Rules

- **One logical change per migration** where possible. Bundling unrelated changes makes rollback analysis harder.
- **Never hand-edit generated SQL** unless absolutely necessary. If you do, add a comment at the top of the SQL file explaining why (`-- manual: backfill required, Prisma cannot express this`).
- **Seeding is separate from migrations.** Do not put data initialization in migration SQL. Use `prisma db seed` (`prisma/seed.mjs`) for seed data.
- **Deployment order:** `migrate deploy` must run before the app starts. This is enforced in the Docker entrypoint — do not change that order.

### Migration Files

Migrations live in `transcendence_app/prisma/migrations/`. Each migration is a directory named `{timestamp}_{description}/` containing `migration.sql`. The `migration_lock.toml` pins the provider — do not edit it.
