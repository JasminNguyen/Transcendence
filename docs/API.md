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

Auth required for all friendship endpoints below.

#### `GET /api/friendships` — List friendships

Returns accepted friendship rows for a specific user. The authenticated user must match the `userId` query parameter.

**Query parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | string | yes | User whose friendships should be listed; must equal authenticated user ID |
| `selectedFields` | string | no | Comma-separated select list. Supported fields: `id`, `userIdA`, `userIdB`, `createdAt` |

If `selectedFields` is missing (or contains no valid fields), the default response fields are `id`, `userIdA`, `userIdB`, `createdAt`.

**Response `200`**

```json
{
  "friendships": [
    {
      "id": "clx123",
      "userIdA": "user_a",
      "userIdB": "user_b",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Missing userId query parameter" }` | `userId` not provided |
| 401 | `{ "error": "Unauthorized" }` | No valid session or `userId` does not match authenticated user |
| 500 | `{ "error": "Failed to fetch friendships" }` | Database or query failure |

#### `GET /api/friend-requests` — List friend requests

Not currently implemented in the App Router route handlers. Calls to this method return method-not-allowed behavior until a `GET` handler is added.

#### `POST /api/friend-requests` — Send / manage friend request

Creates a new friend request from the authenticated user to `idFriend`.

Special behavior:
- if a reverse pending request already exists (`idFriend -> authenticated user`), the server auto-accepts it and creates mirrored friendship rows instead of creating a new friend request

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `idFriend` | string | yes | Target user ID to receive the friend request |

**Responses**

`201` Created (new pending request):

```json
{
  "id": "clx_req",
  "requesterId": "user_a",
  "receiverId": "user_b",
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

`200` OK (reverse pending request auto-accepted):

```json
{
  "message": "Friend request accepted as there was already a pending one"
}
```

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid request body" }` | Malformed body or missing `idFriend` |
| 400 | `{ "error": "You cannot send a friend request to yourself" }` | `idFriend` equals authenticated user |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 404 | `{ "error": "There is no friend with this id." }` | Target user does not exist |
| 409 | `{ "error": "You are already in friendship with <name>" }` | Users are already friends |
| 409 | `{ "error": "You have already requested a friendship with <name> before." }` | Duplicate pending request in same direction |
| 409 | `{ "error": "Friend request already exists" }` | Unique-constraint race during create |
| 500 | `{ "error": "Failed to accept the reverse friend request" }` | Reverse-request auto-accept failed |
| 500 | `{ "error": "Failed to create friend request" }` | Generic create failure |

For friend request cancellation/decline, use `DELETE /api/friend-requests`.

**`DELETE /api/friend-requests` — Decline / cancel request**

Deletes a pending request between two users. The authenticated user must be either `requesterId` or `receiverId`.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requesterId` | string | yes | User who originally sent the request |
| `receiverId` | string | yes | User who originally received the request |

**Response `200`**

```json
{
  "message": "Friend request declined/canceled successfully",
  "deletedCount": 1
}
```

If no matching row exists, response is still `200` with:

```json
{
  "message": "No matching friend request found; nothing to delete",
  "deletedCount": 0
}
```

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid request body" }` | Malformed body or missing IDs |
| 400 | `{ "error": "You cannot cancel a friend request to yourself" }` | `requesterId` equals `receiverId` |
| 401 | `{ "error": "Unauthorized" }` | No valid session or caller is neither requester nor receiver |
| 500 | `{ "error": "Failed to decline/cancel friend request" }` | Delete failure |

For accepting an incoming request, use `POST /api/friendships`.

**`POST /api/friendships` — Accept request**

Accepts an open request and creates mirrored friendship rows in a transaction.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `requesterId` | string | yes | User who originally sent the request |
| `receiverId` | string | yes | User accepting the request; must equal authenticated user |

**Response `201`**

```json
{
  "friendships": [
    {
      "id": "clx_f1",
      "userIdA": "requester",
      "userIdB": "receiver",
      "createdAt": "2026-01-01T00:00:00.000Z"
    },
    {
      "id": "clx_f2",
      "userIdA": "receiver",
      "userIdB": "requester",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid request body" }` | Malformed body or missing IDs |
| 400 | `{ "error": "A user cannot become friends with themselves" }` | `requesterId` equals `receiverId` |
| 401 | `{ "error": "Unauthorized" }` | No valid session or caller is not `receiverId` |
| 404 | `{ "error": "No open friend request found" }` | Request row does not exist |
| 409 | `{ "error": "Friendship already exists" }` | Friendship already accepted |
| 500 | `{ "error": "Failed to create friendship" }` | Transaction failure |

**`DELETE /api/friendships` — Remove friend**

Deletes both directed friendship rows between two users.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | yes | Authenticated user initiating removal |
| `friendId` | string | yes | Friend to remove |

**Response `200`:** `{ "message": "Friendship deleted successfully" }`

The deletion is idempotent: if no matching rows exist, the route still returns `200`.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid request body" }` | Malformed body or missing IDs |
| 400 | `{ "error": "User cannot be friends with themselves" }` | `userId` equals `friendId` |
| 401 | `{ "error": "Unauthorized" }` | No valid session or caller does not match `userId` |
| 500 | `{ "error": "Failed to delete friendship" }` | Delete failure |

### Recipes

#### `GET /api/recipes` — List recipes

No auth required. Returns a paginated list of recipes with a total count.

**Query parameters**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | `1` | Page number (min 1) |
| `pageSize` | number | `10` | Items per page (max 100) |
| `fields` | string | all | Comma-separated list of fields to return. Allowed values: `id`, `name`, `authorId`, `createdAt`, `updatedAt`, `desc`, `descShort`, `ingredientsRaw`, `imageCount`, `servings`, `dietaries` |
| `orderByField` | string | `id` | Field to sort by (must be a valid recipe field) |
| `orderByDirection` | string | `asc` | Sort direction: `asc` or `desc` |
| `where_<field>_<operator>` | mixed | — | Generic filter. e.g. `where_name_contains=pasta`, `where_servings_lte=4`. Supported operators: `equals`, `contains`, `gt`, `gte`, `lt`, `lte`, `mode` |
| `where_dietaries_equals` | string | — | Filter by dietary tag name (e.g. `vegan`) |
| `likedOnly` | boolean | `false` | Auth required. Restricts results to recipes liked by the authenticated user |
| `myPreferenceOnly` | boolean | `false` | Auth required. Restricts results to recipes matching at least one of the authenticated user's dietary preferences. Ignored if the user has no preferences set |

**Response `200`**

```json
{
  "recipes": [
    {
      "id": 1,
      "name": "Pasta al pomodoro",
      "authorId": "abc123",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z",
      "descShort": "A simple tomato pasta.",
      "servings": 2,
      "imageExists": true
    }
  ],
  "total": 42
}
```

`imageExists` is always included and indicates whether a cover image is available for the recipe, regardless of the `fields` parameter.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid fields requested" }` | `fields` or `where_*` contains an unknown field or operator |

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

Auth required. Adds the recipe to the authenticated user's liked recipes.

**URL params:** `id` — recipe ID (integer)

**Request body:** None

**Response `200`:** `{ "liked": true }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid recipe id" }` | `id` is not a number |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 404 | `{ "error": "Recipe not found" }` | Unknown recipe ID |

---

#### `DELETE /api/recipes/[id]/like` — Unlike a recipe

Auth required. Removes the recipe from the authenticated user's liked recipes.

**URL params:** `id` — recipe ID (integer)

**Request body:** None

**Response `200`:** `{ "liked": false }`

**Errors:** same as `POST /api/recipes/[id]/like`

---

#### `GET /api/recipes/likes` — Get liked recipe IDs

Auth required. Returns the list of recipe IDs liked by the authenticated user.

**Response `200`:** `{ "ids": [1, 5, 42] }`

**Errors:** `401` Unauthorized

---

#### `POST /api/recipes/[id]/generate-image` — Generate recipe image

Auth required. Triggers DALL-E 3 image generation for the recipe. The recipe must be owned by the authenticated user and must not already have an image. Limited to 1 generation per user per 24 hours. A lock prevents concurrent generation on the same recipe.

**URL params:** `id` — recipe ID (integer)

**Request body:** None

**Response `200`:** `{ "ok": true }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid recipeId" }` | `id` is not a number |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 403 | `{ "error": "Forbidden" }` | Recipe not owned by user |
| 404 | `{ "error": "Recipe not found" }` | Unknown recipe ID |
| 409 | `{ "error": "Image generation already in progress or image already exists" }` | Lock held or image already generated |
| 429 | `{ "error": "Daily generation limit reached (1/day)" }` | User already generated an image in the past 24 hours |
| 500 | `{ "error": "Image generation failed" }` | OpenAI call failed |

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

Auth required. Accepts up to 2 fridge photos and returns an AI-generated recipe based on the visible ingredients. Limited to 2 successful generations per user per hour (in-memory window, resets on server restart).

**Request body:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `images` | File (repeat) | yes | 1–2 images. Allowed types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`. Max 5 MB each |
| `timeOption` | string | yes | `"fast"` (under 30 min) or `"full"` (no constraint) |
| `tags` | string | no | Comma-separated style tags (max 10 tags, max 50 chars each, alphanumeric + accented chars only) |

**Response `200`:** `{ "recipe": "<markdown string>" }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "..." }` | Validation failure (file count, type, size, invalid `timeOption`, invalid tags) |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 429 | `{ "error": "Rate limit exceeded. Try again in an hour." }` | 2 successful generations already used in the current window |
| 500 | `{ "error": "Internal server error" }` | Unexpected server error |

### Uploads

#### `POST /api/uploads/avatar` — Upload avatar

> TODO (jasnguye): document request/response

#### `POST /api/uploads/recipe` — Upload recipe image

Auth required. Uploads an image for a recipe owned by the authenticated user. Images are appended sequentially (0-indexed internally).

**Request body:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | yes | Image file. Allowed types: `image/webp`, `image/jpeg`, `image/png`. Max 10 MB |
| `kind` | string | yes | Must be `"recipe_image"` |
| `recipeId` | string | yes | ID of the recipe to attach the image to (must be a positive integer) |

**Response `200`:** `{ "message": "File uploaded successfully", "url": "<path>" }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Missing file, kind, or recipeId in the request" }` | Required field absent |
| 400 | `{ "error": "File is too large. Maximum size is 10 MB." }` | File exceeds size limit |
| 400 | `{ "error": "Invalid recipeId" }` | `recipeId` is not a positive integer |
| 400 | `{ "error": "Invalid kind for recipe upload" }` | `kind` is not `"recipe_image"` |
| 400 | `{ "error": "Invalid recipe image file type. Allowed types: WEBP, JPEG, PNG" }` | Unsupported MIME type |
| 401 | `{ "error": "Unauthorized! User not logged in" }` | No valid session |
| 403 / 404 | `{ "error": "..." }` | Recipe not found or not owned by user |
| 500 | `{ "error": "Failed to upload file" }` | Unexpected server error |

---

#### `DELETE /api/uploads/recipe` — Delete recipe image

Auth required. Deletes a specific image (or the last one) from a recipe owned by the authenticated user. Remaining images are reindexed to fill the gap.

**Query parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `recipeId` | number | yes | ID of the recipe |
| `imageIndex` | number | no | 1-based index of the image to delete. Defaults to the last image if omitted |

**Response `200`:** `{ "message": "Image deleted successfully" }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "..." }` | Missing `recipeId`, invalid params, or `imageIndex` out of range |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 403 / 404 | `{ "error": "..." }` | Recipe not found or not owned by user |
| 500 | `{ "error": "Failed to delete image" }` | Unexpected server error |

### Admin

#### `POST /api/admin/generate-image` — Trigger image generation (admin)

Auth required. Generates a DALL-E 3 image for any recipe by ID. No ownership check, no rate limit, no lock — intended for admin/backfill use only. Overwrites any existing image at index 0.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `recipeId` | number | yes | ID of the recipe to generate an image for |

**Response `200`:** `{ "ok": true }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid recipeId" }` | `recipeId` is not a number |
| 401 | (redirect/throw) | No valid session |
| 404 | `{ "error": "Recipe not found" }` | Unknown recipe ID |
| 500 | `{ "error": "No image returned" }` | OpenAI call failed |

### System

#### `GET /api/health` — Health check

#### `GET /api/metrics` — Prometheus metrics

## Error Codes

> TODO: document common error codes and their meanings
