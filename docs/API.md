# API Reference

## Authentication

## Endpoints

### Auth

#### `POST /api/users` — Register user

#### `POST /api/login` — Login

#### `POST /api/logout` — Logout

#### `POST /api/verify-email` — Verify email

#### `POST /api/verify-email/resend` — Resend verification email

#### `POST /api/passwordChange` — Change password

### Two-Factor Authentication

#### `POST /api/2FA/setup` — Enable 2FA

#### `POST /api/2FA/verify` — Verify 2FA code

#### `POST /api/2FA/disable` — Disable 2FA

### Users & Profile

#### `GET /api/users` — List users

#### `GET /api/users/me` — Get current user

#### `GET /api/profile` — Get current user profile

#### `PUT /api/profile` — Update profile

#### `GET /api/getAvatar/[userId]` — Get user avatar

#### `GET /api/onlineStatus/setLastSeen` — Update last seen

### Friends

#### `GET /api/friendships` — List friendships

#### `GET /api/friend-requests` — List friend requests

#### `POST /api/friend-requests` — Send / manage friend request

### Recipes

#### `GET /api/recipes` — List recipes

#### `POST /api/recipes` — Create recipe

#### `POST /api/recipes/[id]/like` — Like a recipe

#### `GET /api/recipes/likes` — Get liked recipes

#### `GET /api/recipes/[id]/generate-image` — Generate recipe image

### Drafts (AI Recipe Pipeline)

#### `POST /api/drafts/prepare` — Prepare draft from raw input

#### `GET /api/drafts` — List drafts

#### `GET /api/drafts/[id]` — Get draft

#### `POST /api/drafts/[id]/generate` — Generate draft via AI

#### `POST /api/drafts/[id]/retry` — Retry failed draft

### Fridge

#### `POST /api/fridge` — Upload fridge image, get recipe suggestions

### Uploads

#### `POST /api/uploads/avatar` — Upload avatar

#### `POST /api/uploads/recipe` — Upload recipe image

#### `DELETE /api/uploads/recipe/[id]` — Delete recipe image

### Admin

#### `GET /api/admin/generate-image` — Admin image generation

#### `POST /api/admin/generate-image` — Trigger image generation

### System

#### `GET /api/health` — Health check

#### `GET /api/metrics` — Prometheus metrics

## Error Codes
