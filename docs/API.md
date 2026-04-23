# API Reference

## Authentication

Session-based. On successful login the server issues a 64-character hex token (`crypto.randomBytes(32)`), stores a SHA-256 hash of it in the `Session` table, and sets it as the `session` cookie.

| Property | Value |
|----------|-------|
| Cookie name | `session` |
| Cookie flags | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production |
| Session lifetime | 7 days (full), 2 minutes (temporary 2FA session) |
| Storage | Only the SHA-256 hash of the token is stored server-side |

**Temporary 2FA sessions.** When a user with 2FA enabled submits valid credentials, the server creates a short-lived session with `tempSessionFor2FA = true`. This session is only accepted by `POST /api/2FA/verify`; all other protected routes treat it as unauthenticated. On successful code verification the flag is cleared and a full 7-day session is issued.

Protected routes return `401 Unauthorized` when the cookie is missing, the session row is not found, or the session has expired. Expired rows are deleted lazily when the session is looked up.

## Endpoints

### Auth

#### `POST /api/users` — Register user

Public. Creates a new user with a bcrypt-hashed password and sends an email verification link. The user cannot log in until the email is verified.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `username` | string | yes | Unique username (3-25 chars, letters/numbers/`._-`) |
| `email` | string | yes | Unique email; stored lowercased |
| `password` | string | yes | Minimum 6 characters |
| `name` | string | yes | Display name, max 80 chars |
| `dateOfBirth` | string | no | `YYYY-MM-DD`, past date |
| `country` | string | no | Max 80 chars |
| `city` | string | no | Max 80 chars |

**Response `201`:** `{ "id", "email", "name", "username", "createdAt", "updatedAt" }` (password is never returned).

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed body |
| 400 | `{ "error": "<message>" }` | Validation failure (field format, password length, etc.) |
| 409 | `{ "error": "<message>", "fields": ["email"] }` | Duplicate `email` or `username` |
| 500 | `{ "error": "Could not create user" }` | Unexpected failure |

Verification email delivery is fire-and-forget: a send failure is logged but does not turn the signup into a `500`. The client can trigger a resend via `/api/verify-email/resend`.

---

#### `POST /api/login` — Login

Public. Validates credentials and returns a session cookie. If the account has 2FA enabled, the returned session is a temporary 2FA session (see `Authentication` section).

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `username_email` | string | yes | Username or email |
| `password` | string | yes | Password |

**Response `200`:** `{ "message": "Sign in successful", "tempSessionFor2FA": <boolean> }` — `session` cookie is set. When `tempSessionFor2FA` is `true`, the client must redirect to the 2FA code form and call `POST /api/2FA/verify` within 2 minutes.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed body |
| 400 | `{ "error": "Username or email is required and must be a string" }` | Missing/invalid `username_email` |
| 400 | `{ "error": "Password is required and must be a string" }` | Missing/invalid `password` |
| 401 | `{ "error": "Invalid credentials" }` | Unknown user or wrong password |
| 403 | `{ "error": "Please verify your e-mail address before logging in." }` | Account exists but `emailVerified = false` |
| 500 | `{ "error": "Database error: ..." }` or `{ "error": "An unexpected error occurred" }` | Unexpected failure |

---

#### `POST /api/logout` — Logout

Deletes the current session row (if any) and clears the `session` cookie. Always returns `200` — calling it without a session is a no-op.

**Request body:** None.

**Response `200`:** `{ "ok": true }`

---

#### `GET /api/verify-email?token=<token>` — Verify email

Public. Consumes a verification token: marks the user's email as verified and deletes the token in a single transaction. Always returns a redirect.

**Query parameters**

| Parameter | Required | Description |
|-----------|----------|-------------|
| `token` | yes | Raw token from the verification email |

**Responses (all redirects)**

| Location | Condition |
|----------|-----------|
| `/login?verified=true` | Token valid and consumed |
| `/verify-email/error?reason=missing_token` | `token` query parameter missing |
| `/verify-email/error?reason=invalid_token` | No matching token in database |
| `/verify-email/error?reason=expired_token` | Token expired; the row is deleted before redirecting |

---

#### `POST /api/verify-email/resend` — Resend verification email

Public. Sends a fresh verification link if the address belongs to an unverified user. The response is identical whether or not the email exists or is already verified — this prevents user enumeration.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | yes | Email address |

**Response `200`:** `{ "message": "If that address is registered, a new link has been sent." }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed body |
| 400 | `{ "error": "Email is required and must be a string" }` | Missing/invalid `email` |

---

#### `POST /api/passwordChange` — Change password

Auth required. Updates the authenticated user's password. The current password must be re-verified.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `currentPassword` | string | yes | Current password |
| `newPassword` | string | yes | New password (minimum 6 characters) |
| `confirmPassword` | string | yes | Must match `newPassword` |

**Response `200`:** `{ "message": "Password changed successfully" }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed body |
| 400 | `{ "error": "<field> is required and must be a string" }` | Missing/invalid field |
| 400 | `{ "error": "New password must be at least 6 characters long" }` | Weak new password |
| 400 | `{ "error": "New password and confirm password do not match" }` | Mismatch |
| 401 | `{ "error": "Unauthorized user" }` | No valid session |
| 401 | `{ "error": "The current password you typed in is incorrect" }` | Current password wrong |
| 500 | `{ "error": "Failed to update password" }` | Database update failed |

### Two-Factor Authentication

Time-based One-Time Password (TOTP) compatible with authenticator apps. Setup is a two-step flow: `setup` provisions a temporary secret and returns a QR code; `verify` confirms the user can generate a valid code, promotes the temporary secret to permanent, and returns one-time recovery codes. The same `verify` endpoint also handles the 2FA challenge during login.

#### `POST /api/2FA/setup` — Enable 2FA

Auth required. Generates a fresh TOTP secret and stores it in `twoFactorTemp`. Until verification, 2FA is not yet active on the account.

**Request body:** None.

**Response `200`**

```json
{
  "qrDataUrl": "data:image/png;base64,...",
  "otpauth": "otpauth://totp/..."
}
```

**Errors:** `401` (redirect/throw) — `checkUserLoggedIn()` redirects unauthenticated requests to `/login`.

---

#### `POST /api/2FA/verify` — Verify 2FA code

Auth required. Accepts both the full session (setup flow) and a temporary 2FA session (login flow) — see the `Authentication` section.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `code` | string | yes | Six-digit TOTP code (`^\d{6}$`) |

**Responses**

- **Setup flow** (2FA not yet enabled on account): `200 { "success": true, "recoveryCodes": ["...", ...] }` — five plain-text recovery codes are returned **once**; only their bcrypt hashes are stored. The temporary secret is promoted to `twoFactorSecret` and `twoFactorEnabled` is set to `true`.
- **Login flow** (2FA already enabled): `200 { "message": "Sign in successful", "tempSessionFor2FA": false }` — a fresh full-length session cookie replaces the temporary one.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid request body" }` | Malformed body |
| 400 | `{ "error": "Missing or invalid code" }` | Code not a 6-digit string |
| 400 | `{ "error": "Invalid code" }` | TOTP mismatch |
| 400 | `{ "error": "2FA secret not found for this user" }` | Login flow without a stored secret (inconsistent state) |
| 401 | `{ "error": "User not authenticated" }` | No valid session (including expired temp session) |
| 401 | `{ "error": "Unauthorized" }` | Session cookie resolved but token hash missing on login-flow branch |

---

#### `POST /api/2FA/disable` — Disable 2FA

Auth required. Clears `twoFactorEnabled`, `twoFactorSecret`, and `twoFactorTemp` and deletes all recovery codes for the user.

**Request body:** None.

**Response `200`:** `{ "success": true }`

**Errors:** `401` (redirect/throw) — `checkUserLoggedIn()` redirects unauthenticated requests to `/login`.

### Users & Profile

#### `GET /api/users` — List users

Returns a filtered list of users ordered by most recently created. Field selection and filter operators mirror the `/api/recipes` query style (`selectedFields`, `where_<field>_<operator>`).

**Query parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `scope` | string | no | `"browse"` excludes the authenticated user, users who are not email-verified, existing friends, and users the caller has already sent a request to. Omit (or `"all"`) for no scope filtering |
| `selectedFields` | string | no | Comma-separated field list (e.g. `id,username,name`) |
| `where_<field>_<operator>` | mixed | no | Generic filter. Supported operators: `equals`, `contains`, `gt`, `gte`, `lt`, `lte`, `mode` |

**Response `200`:** `{ "users": [...], "total": <number> }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid query parameters" }` | Unknown field/operator in `selectedFields` or `where_*` |
| 401 | `{ "error": "Unauthorized user" }` | `scope=browse` without a valid session |

---

#### `PATCH /api/profile` — Update one profile field

Auth required. Updates exactly one field on the authenticated user. Validation and normalisation are applied per field (see the README's *Registration and Profile Form Rules*). `avatarUrl` takes a storage key returned by `/api/uploads/avatar`; `dietaries` takes an array of dietary preference names.

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `field` | string | yes | One of `username`, `email`, `name`, `dateOfBirth`, `country`, `city`, `dietaries`, `avatarUrl` |
| `value` | mixed | yes | Value for the selected field; `null` or `""` clears optional location fields; `null` as `avatarUrl` deletes the avatar |
| `sizeBytes` | number | no | File size in bytes, used only with `avatarUrl` updates |

**Response `200`**

For field updates other than `dietaries`, returns the refreshed profile projection:

```json
{
  "username": "...",
  "email": "...",
  "name": "...",
  "dateOfBirth": "...",
  "country": "...",
  "city": "...",
  "avatar": { "url": "..." }
}
```

For `dietaries`: `{ "dietaries": ["vegan", "gluten free"] }`.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Invalid JSON format" }` | Malformed body |
| 400 | `{ "error": "Invalid field" }` | Unknown `field` value |
| 400 | `{ "error": "<message>" }` | Per-field validation failure |
| 400 | `{ "error": "Value must be an array of dietary names" }` | `dietaries` value not a string array |
| 400 | `{ "error": "Unknown dietary preferences: ..." }` | Dietary name not present in catalogue |
| 400 | `{ "error": "Avatar sizeBytes must be a non-negative integer" }` | Invalid `sizeBytes` |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 409 | `{ "error": "<message>", "fields": ["email"] }` | Duplicate `email` or `username` |
| 500 | `{ "error": "Could not update profile" }` | Unexpected failure |

---

#### `GET /api/getAvatar` — Get current user's avatar

Auth required. Streams the authenticated user's avatar file from disk with the stored MIME type. `Cache-Control: private, no-store` prevents intermediary caching.

**Response `200`:** Raw image bytes with `Content-Type` matching the stored avatar.

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "<message>" }` | Stored storage key failed safety check |
| 401 | `{ "error": "Unauthorized" }` | No valid session |
| 404 | `{ "error": "Avatar not found" }` | User has no avatar row |
| 404 | `{ "error": "Avatar file not found on disk" }` | Row exists but the file is missing |

---

#### `POST /api/onlineStatus/setLastSeen` — Update last seen

Auth required. Writes `now` to the authenticated user's `lastSeenAt` column; used as a heartbeat by the client to drive the online-status indicator.

**Request body:** None.

**Response `200`:** `{ "ok": true, "lastSeenAt": "<ISO 8601>" }`

**Errors:** `401 { "error": "Unauthorized user" }`.

---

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

Auth required. Uploads an avatar image and returns a storage key. The returned `storageKey` and `sizeBytes` must be submitted to `PATCH /api/profile` (`field: "avatarUrl"`) to actually attach the avatar to the user.

**Request body:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | yes | Image file. Allowed types: `image/png`, `image/jpeg`, `image/webp`, `image/gif`. Max 10 MB |
| `kind` | string | yes | Must be `"avatar"` |

**Response `200`:** `{ "message": "File uploaded successfully", "storageKey": "<key>", "sizeBytes": <number> }`

**Errors**

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "error": "Missing file or kind in the request" }` | Required field absent |
| 400 | `{ "error": "File is too large. Maximum size is 10 MB." }` | File exceeds size limit |
| 400 | `{ "error": "Invalid kind for avatar upload" }` | `kind` is not `"avatar"` |
| 400 | `{ "error": "Invalid avatar file type. Allowed types: PNG, JPEG, WEBP, GIF." }` | Unsupported MIME type |
| 401 | `{ "error": "Unauthorized! User not logged in" }` | No valid session |
| 500 | `{ "error": "Failed to upload file" }` | Unexpected server error |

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
