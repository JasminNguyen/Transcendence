# API Reference

## Authentication

> TODO (jasnguye): document authentication overview (session tokens, cookie name, expiry)

## Endpoints

### Auth

> TODO (jasnguye): document request/response for auth endpoints below

#### `POST /api/users` — Register user

#### `POST /api/login` — Login

#### `POST /api/logout` — Logout

#### `POST /api/verify-email` — Verify email

#### `POST /api/verify-email/resend` — Resend verification email

#### `POST /api/passwordChange` — Change password

### Two-Factor Authentication

> TODO (jasnguye): document request/response for 2FA endpoints below

#### `POST /api/2FA/setup` — Enable 2FA

#### `POST /api/2FA/verify` — Verify 2FA code

#### `POST /api/2FA/disable` — Disable 2FA

### Users & Profile

> TODO (jasnguye): document request/response for user/profile endpoints below (user deletion already documented above)

#### `GET /api/users` — List users

#### `GET /api/users/me` — Get current user

#### `GET /api/profile` — Get current user profile

#### `PUT /api/profile` — Update profile

#### `GET /api/getAvatar/[userId]` — Get user avatar

#### `DELETE /api/users/me` — Delete own account

Auth required. Password must be confirmed before deletion. Permanently removes the authenticated user and all their data in a single atomic transaction, then clears the session cookie.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `password` | string | yes | Current account password for confirmation |

**Response `200`:** `{ "message": "Account deleted" }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed body |
| 400 | `{ "error": "Password is required" }` | Empty password field |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 401 | `{ "error": "Incorrect password" }` | Password mismatch |
| 500 | `{ "error": "Failed to delete account" }` | Transaction failure |

**Cascading deletes (transactional)**

1. `RecipeDraft` rows owned by user
2. `Recipe` rows (cascades to `RecipeIngredient`, `RecipeStep`, recipe `Asset` records)
3. `RawInput` rows created by user
4. `User` row (cascades to `Session`, `EmailVerificationToken`, `RecoveryCode`, `Friendship`, `FriendRequest`, avatar `Asset`, recipe-like join rows)

Asset files (avatar, recipe images) are deleted from disk asynchronously after the response is sent. Disk cleanup failures are silently ignored — the database record is already gone.

---

#### `GET /api/onlineStatus/setLastSeen` — Update last seen

### Friends

> TODO (mstracke): document request/response for friendship endpoints below

#### `GET /api/friendships` — List friendships

#### `GET /api/friend-requests` — List friend requests

#### `POST /api/friend-requests` — Send / manage friend request

### Recipes

#### `GET /api/recipes` — List recipes

> TODO (tdeliot): document query params, response shape, and filtering options

#### `POST /api/recipes` — Publish recipe from draft

Auth required. Promotes a completed `RecipeDraft` to a permanent `Recipe`. Creates `Recipe`, `RecipeIngredient`, and `RecipeStep` rows in a single transaction. Ingredients are upserted into the master catalogue by name before the transaction. Duplicate ingredients on the same recipe (same `recipeId` + `ingredientId`) are silently skipped.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `draftId` | string | yes | ID of the `RecipeDraft` to publish (must be `COMPLETE`) |

**Response `201`:** `{ "recipeId": 42 }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid request body" }` | Malformed body or missing `draftId` |
| 400 | `{ "error": "Draft has no title" }` | Draft `meta.title` is empty |
| 400 | `{ "error": "Draft has no ingredients" }` | No ingredient has a non-empty `nameRaw` |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 403 | `{ "error": "Forbidden" }` | Draft belongs to another user |
| 404 | `{ "error": "Draft not found" }` | Unknown `draftId` |
| 409 | `{ "error": "Draft is not ready to publish" }` | Draft status is not `COMPLETE` |

---

#### `POST /api/recipes/[id]/like` — Like a recipe

> TODO (tdeliot): document request/response

#### `GET /api/recipes/likes` — Get liked recipes

> TODO (tdeliot): document request/response

#### `GET /api/recipes/[id]/generate-image` — Generate recipe image

> TODO (tdeliot): document request/response

### Drafts (AI Recipe Pipeline)

#### `POST /api/drafts/prepare` — Prepare draft from raw input

Auth required. Creates a `RawInput` record (keyed by SHA-256 hash of cleaned text) and a `RecipeDraft` in `GENERATING` status. If an identical input was submitted before, returns the existing draft ID with `reused: true` instead of creating a new one. The client should immediately connect to the SSE generate endpoint.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `rawText` | string | yes | Raw recipe text (min 1 character) |
| `sourceType` | `"PASTE"` \| `"OCR"` \| `"URL"` | no | Input origin — defaults to `"PASTE"` |

**Response `201`**

```json
{ "draftId": "<id>", "reused": true }
```

`reused` is only present (and `true`) when an existing draft was returned.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed request body |
| 400 | `{ "error": "<message>" }` | Validation failure |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 429 | `{ "error": "Daily AI request limit reached", "limit": 10, "resetAt": "<ISO8601>" }` | Per-user daily cap exceeded |

---

#### `GET /api/drafts` — List drafts

> Not yet implemented.

---

#### `GET /api/drafts/[id]` — Get draft

Auth required. Returns a single `RecipeDraft` including its nested `RawInput`.

**URL params:** `id` — RecipeDraft ID

**Response `200`**

```json
{
  "id": "<id>",
  "status": "GENERATING | COMPLETE | FAILED",
  "draft": {
    "meta": { "title": "...", "servings": "...", "time": "...", "descShort": "..." },
    "ingredients": [
      {
        "originalLine": "...",
        "quantityRaw": "...",
        "unitRaw": "...",
        "nameRaw": "...",
        "noteRaw": "...",
        "parseStatus": "...",
        "confidence": 0.95,
        "resolvedUnitId": 3
      }
    ],
    "steps": [{ "text": "...", "confidence": 0.9 }],
    "issues": [{ "code": "...", "message": "...", "severity": "warning" }],
    "confidence": 0.88
  },
  "confidence": 0.88,
  "model": "gpt-4o-mini",
  "promptVersion": "...",
  "rawInput": { "...": "..." }
}
```

**Errors:** `401` Unauthorized · `403` Forbidden (not owner) · `404` Not found

---

#### `PATCH /api/drafts/[id]` — Update draft

Auth required. Saves user edits to the draft JSON blob. The full `draft` shape is validated with Zod. `resolvedUnitId` values are stored as-is; unit resolution is not re-run on edit.

**URL params:** `id` — RecipeDraft ID

**Request body:** Full `draft` object (same shape as the `draft` field returned by GET).

**Response `200`:** `{ "id": "<id>" }`

**Errors:** `400` Validation failure · `401` Unauthorized · `403` Forbidden · `404` Not found

---

#### `DELETE /api/drafts/[id]` — Delete draft

Auth required. Permanently deletes the `RecipeDraft` row. The associated `RawInput` is intentionally preserved to keep the deduplication hash valid for future submissions.

**URL params:** `id` — RecipeDraft ID

**Response `200`:** `{ "success": true }`

**Errors:** `401` Unauthorized · `403` Forbidden · `404` Not found

---

#### `GET /api/drafts/[id]/generate` — Stream AI generation (SSE)

Auth required. Streams the AI-generated structured recipe back to the client via Server-Sent Events. The draft must already exist in `GENERATING` status (created by `POST /api/drafts/prepare`).

**URL params:** `id` — RecipeDraft ID

**Response:** `Content-Type: text/event-stream`

Each line is a JSON-encoded event:

| `type` | Payload | Meaning |
|--------|---------|---------|
| `delta` | `{ "type": "delta", "text": "..." }` | Partial JSON chunk from the model |
| `complete` | `{ "type": "complete" }` | Generation finished successfully |
| `already_complete` | `{ "type": "already_complete" }` | Draft was already `COMPLETE`; no re-generation |
| `error` | `{ "type": "error", "code": "...", "message": "..." }` | Generation error |
| — | `[DONE]` | Stream termination sentinel |

**Error codes in SSE `error` events**

| Code | Meaning |
|------|---------|
| `DRAFT_FAILED` | Draft previously failed; use retry endpoint |
| `NOT_A_RECIPE` | Input rejected — not a cooking recipe |
| `MISSING_RESULT` | Generation completed but produced no data |
| `STREAM_ERROR` | Unexpected streaming error |

On success, the draft is persisted with status `COMPLETE` and ingredient unit strings resolved against the unit catalogue before saving.

**HTTP errors:** `401` Unauthorized · `403` Forbidden · `404` Not found

---

#### `POST /api/drafts/[id]/retry` — Retry failed draft

Auth required. Creates a new `RecipeDraft` in `GENERATING` status reusing the same `RawInput` as the referenced draft. Returns immediately; connect to the generate SSE endpoint with the new ID to start generation.

**URL params:** `id` — ID of the draft whose raw input to reuse

**Request body:** None

**Response `201`:** `{ "draftId": "<newId>" }`

**Errors:** `401` Unauthorized · `403` Forbidden · `404` Draft not found

### Fridge

#### `POST /api/fridge` — Upload fridge image, get recipe suggestions

> TODO (tdeliot): document request/response

### Uploads

#### `POST /api/uploads/avatar` — Upload avatar

> TODO (jasnguye): document request/response

#### `POST /api/uploads/recipe` — Upload recipe image

> TODO (tdeliot): document request/response

#### `DELETE /api/uploads/recipe/[id]` — Delete recipe image

> TODO (tdeliot): document request/response

### Admin

> TODO (tdeliot): document admin endpoints

#### `GET /api/admin/generate-image` — Admin image generation

#### `POST /api/admin/generate-image` — Trigger image generation

### System

#### `GET /api/health` — Health check

#### `GET /api/metrics` — Prometheus metrics

## Error Codes

> TODO: document common error codes and their meanings
