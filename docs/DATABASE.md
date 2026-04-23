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

## Referential Actions Cheat Sheet

### `Cascade`

`Cascade` means that when a parent row is deleted or its referenced key changes, the related child rows are updated automatically by the database.

- `onDelete: Cascade` deletes dependent rows automatically
- `onUpdate: Cascade` updates dependent foreign keys automatically

Example:
- `Session.userId` points to `User.id`
- If that relation uses `onDelete: Cascade`, deleting the user also deletes that user's sessions

Why use it:
- prevents orphaned rows
- keeps related data consistent
- reduces cleanup logic in application code

Tradeoff:
- deleting one parent row can remove many related rows, so cascades should stay narrow and intentional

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

Central user record. Holds credentials, profile, 2FA state, and relations to auth tokens, sessions, recipes, dietary preferences, and the social graph.

| Field | Type | Notes |
|-------|------|-------|
| `id` | `String` (CUID) | Primary key |
| `name` | `String` | Display name |
| `email` | `String` unique | Stored lowercased |
| `username` | `String` unique | Login identifier alongside email |
| `password` | `String` | bcrypt hash (10 rounds); never returned by any API |
| `dateOfBirth` | `DateTime?` | Optional |
| `country` | `String?` | Optional |
| `city` | `String?` | Optional |
| `emailVerified` | `Boolean` | Default `false`; flipped to `true` when a verification token is consumed. Login is blocked while `false` |
| `twoFactorEnabled` | `Boolean` | Default `false`; `true` once the user has completed 2FA setup |
| `twoFactorSecret` | `String?` | Permanent TOTP secret used during the login flow |
| `twoFactorTemp` | `String?` | Temporary TOTP secret held during setup; moved to `twoFactorSecret` on successful verify, cleared on disable |
| `lastSeenAt` | `DateTime?` | Heartbeat timestamp driven by `POST /api/onlineStatus/setLastSeen`; `null` until first heartbeat |
| `createdAt` / `updatedAt` | `DateTime` | Standard Prisma timestamps |

**Relations**

| Relation | Cardinality | Delete behaviour |
|----------|-------------|------------------|
| `sessions` | 1—n `Session` | Cascade on user delete |
| `emailVerificationTokens` | 1—n `EmailVerificationToken` | Cascade |
| `recoveryCodes` | 1—n `RecoveryCode` | Cascade |
| `avatar` | 0—1 `Asset` (`UserAvatar`) | Avatar `Asset` cascades on user delete |
| `dietaries` | n—n `Dietary` (`UserDietary`) | — |
| `friends` / `friendsOf` | n—n `Friendship` | Cascade |
| `friendRequestsSent` / `friendRequestsReceived` | 1—n `FriendRequest` | Cascade |
| `recipes` | 1—n `Recipe` | Restrict — recipes must be deleted explicitly before the user can be removed |
| `likedRecipes` | n—n `Recipe` (`UserLikedRecipes`) | — |
| `rawInputs` | 1—n `RawInput` | Deleted explicitly inside the account-deletion transaction |

### Authentication

Authentication state is split across four tables: the `User` row itself (credentials + 2FA flags), `Session` (issued session tokens), `EmailVerificationToken` (email-confirmation links), and `RecoveryCode` (2FA backup codes).

Tokens are never stored in plain text — the server stores the SHA-256 hash of session and verification tokens, and the bcrypt hash of recovery codes. The raw token is only visible to the user (in the session cookie, the verification email, or once at setup time for recovery codes).

All three token tables cascade on user delete, so account removal leaves no orphaned auth state.

#### Session

Represents an issued session token for a signed-in user.

Notable fields:
- `tokenHash` — `String` unique: SHA-256 hash of the 64-char hex session token; the raw token lives only in the `session` cookie
- `tempSessionFor2FA` — `Boolean`, default `false`: marks a short-lived session created during the 2FA login challenge. Only `POST /api/2FA/verify` accepts it; other protected routes treat it as unauthenticated. Flipped to `false` once the user submits a valid TOTP code
- `expiresAt` — `DateTime`: 7 days from creation for a full session, 2 minutes for a temporary 2FA session. Expired rows are deleted lazily on the next lookup

Delete semantics: `userId` cascades on user delete.

#### EmailVerificationToken

One-time token sent in the account-verification email.

Notable fields:
- `tokenHash` — `String` unique: SHA-256 hash of the raw token; the raw value only exists in the outgoing email link
- `expiresAt` — `DateTime`: verification window; expired rows are deleted on attempted use and the user is redirected to the error page

Delete semantics: deleted in the same transaction that flips `User.emailVerified` to `true`; `userId` cascades on user delete. `POST /api/verify-email/resend` rotates the token by inserting a fresh row for the user.

#### RecoveryCode

Backup codes for 2FA. Five codes are generated per user at 2FA setup, shown once, and stored as bcrypt hashes.

Notable fields:
- `codeHash` — `String`: bcrypt hash of the recovery code (10 rounds); **not unique** — collisions are vanishingly unlikely but the schema does not enforce uniqueness
- `usedAt` — `DateTime?`: set when a code is consumed; `null` means the code is still available
- indexed on `userId` for quick lookup during verification

Delete semantics: `userId` cascades on user delete. Disabling 2FA (`POST /api/2FA/disable`) deletes all recovery codes for the user; re-enabling generates a fresh set.

### Social

Social relationships are modeled as a two-stage lifecycle: `FriendRequest` stores open requests, and `Friendship` stores accepted relationships.

Accepted friendships use a mirrored pair pattern (two directional rows: `A -> B` and `B -> A`) so read queries can stay simple and index-friendly.

Lifecycle rules:
- send request: insert one `FriendRequest`
- accept request: delete `FriendRequest`, insert both `Friendship` rows in one transaction
- reject/cancel request: delete `FriendRequest` only

Both social models cascade on user deletion, preventing orphaned graph rows.

#### Friendship

Represents one directional edge of an accepted friendship. The application layer enforces that every row has a mirrored counterpart.

Notable fields:
- `userIdA` / `userIdB` - directional endpoints of the friendship edge
- `createdAt` - timestamp when the accepted edge was created

Constraints: unique on `(userIdA, userIdB)` to prevent duplicate directed edges; indexes on both user FKs for fast adjacency lookups.

Delete semantics: both relations (`userA`, `userB`) use `onDelete: Cascade`.

#### FriendRequest

Represents an open pending request from one user to another.

Notable fields:
- `requesterId` - sender of the request
- `receiverId` - recipient of the request
- `createdAt` - request creation timestamp

Status semantics: there is no persisted status enum in this model. Rows represent only OPEN requests; accept/reject/cancel is expressed by deleting the row.

Constraints: unique on `(requesterId, receiverId)` to prevent duplicate open requests in the same direction; indexes on both user FKs.

Delete semantics: both relations (`requester`, `receiver`) use `onDelete: Cascade`.

### Recipe Pipeline

#### Recipe

Core recipe record. Owned by a `User` (`authorId`). Holds metadata and relations to all structured content.

Notable fields:
- `authorId` — `onDelete: Restrict`: user cannot be deleted while they own recipes
- `ingredientsRaw` — `Json?`: unprocessed AI output snapshot retained for debugging and reprocessing

#### RecipeIngredient

Join table between `Recipe` and `Ingredient`. Stores per-recipe quantity, unit, and presentation data.

Notable fields:
- `quantity` — `Decimal(10,3)?`: `null` means "to taste" or unstructured entry, not missing data
- `unitId` — `onDelete: SetNull`: unit deletion does not remove the ingredient row

Constraints: unique on `(recipeId, ingredientId)`; indexes on both FKs.

#### RecipeStep

Ordered cooking steps for a recipe. Position is 0-indexed and set at insertion time.

Compound index on `(recipeId, position)` for efficient ordered reads.

#### RawInput

Stores the original user-submitted text before AI processing. Deduplication is hash-based: a SHA-256 hash of the cleaned text prevents redundant API calls for identical inputs.

Notable fields:
- `hash` — SHA-256 of cleaned text; used for deduplication lookup before calling the AI
- `createdById` — `onDelete: SetNull`: row is preserved after the user is deleted

One `RawInput` can produce multiple `RecipeDraft` rows (retries, model experiments).

#### RecipeDraft

AI-generated structured draft produced from a `RawInput`. Captures the full model response including metadata for auditing and debugging.

Notable fields:
- `confidence` — **Deprecated**; retained for schema compatibility only
- `draft` — `Json?`: full structured AI output (title, ingredients, steps, warnings)
- `issues` — `Json?`: structured warnings returned by the model (e.g. ambiguous quantities)
- `providerResponseMeta` — `Json?`: raw provider metadata (token counts, finish reason)
- `status` — state machine: `GENERATING` → `COMPLETE` or `FAILED`

### Supporting Lookups

These tables form the ingredient and unit catalogue. They are shared across all recipes and are not user-scoped.

#### Ingredient

Master catalogue of known ingredients. Names are globally unique. Ingredients are never deleted if in use (Restrict on `RecipeIngredient`).

#### IngredientCategory

Groups ingredients and declares which measurement dimension is standard for that group. Used by the unit resolution logic to suggest or validate units.

Notable fields:
- `preferredDimension` — drives unit suggestion and scaling display logic for ingredients in this category

#### Unit

Every measurement unit accepted as input or stored. Conversion to a dimension base unit is stored as `toBase` (grams for WEIGHT, ml for VOLUME).

Notable fields:
- `toBase` — `Float?`: multiplier to base unit; `null` for COUNT and UNSTRUCTURED (no numeric conversion possible)

#### PreferredUnit

Rules for selecting the display unit given a quantity and dimension. Evaluated in `position ASC` order; first matching row wins. This lets the UI show `"2 tsp"` instead of `"10 ml"` and `"1.2 kg"` instead of `"1200 g"`.

Index on `(dimension, position)` for ordered rule lookup.

**Example rule chain for VOLUME:**

| position | thresholdMax | unit |
|----------|-------------|------|
| 1 | 15 | tsp |
| 2 | 60 | tbsp |
| 3 | 1000 | ml |
| 4 | ∞ | l |

#### Dietary

A shared tag table used for both recipe categorisation and user dietary preferences.

| Column | Type | Description |
|--------|------|-------------|
| `id` | `Int` PK | Auto-incremented identifier |
| `name` | `String` unique | Tag name (e.g. `"vegan"`, `"gluten free"`) |

**Relations**
- `recipes` — many-to-many with `Recipe` via `RecipeDietary`. A recipe can have multiple dietary tags.
- `users` — many-to-many with `User` via `UserDietary`. A user's saved preferences drive filtering (`myPreferenceOnly`) and are injected as hard constraints into the fridge recipe prompt.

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
