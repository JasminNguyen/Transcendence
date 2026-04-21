*This project has been created as part of the 42 curriculum by jasnguye, jholterh, maweiss, mstracke, tdeliot.*

# Transcendence — TODO: Project subtitle

TODO: One-sentence tagline

---

## Description

TODO: 2-3 paragraphs: what the app is, what problem it solves, what makes it unique

### Key Features

TODO: Bullet list of main features (auth, recipes, fridge AI, friends, monitoring, ...)

---

## Instructions

### Prerequisites

TODO: List required software + versions (Node.js, Docker, make, pnpm, ...)

### Environment Setup

```bash
cp .env.example .env
# Fill in the required values (see .env.example for reference)
```

| Variable | Required | Description |
|----------|----------|-------------|
| `APP_URL` | yes | Public URL of the app — `https://localhost:8443` for production (`make prod`) |
| `DEV_APP_URL` | yes | App URL for development — `http://localhost:3000` for `make dev` |
| `POSTGRES_PASSWORD` | yes | Postgres container password; must match the password in `DATABASE_URL` |
| `DATABASE_URL` | yes | Full Prisma connection string — use `@localhost` for `make dev`, `@db` for `make prod` |
| `EMAIL_FROM` | yes | Sender name + address shown in outgoing emails (e.g. `Transcendence <you@example.com>`) |
| `EMAIL_HOST` | yes | SMTP hostname (e.g. `smtp.gmail.com`) |
| `EMAIL_PORT` | yes | SMTP port (`587` for STARTTLS, `465` for SSL) |
| `EMAIL_SECURE` | yes | `true` for port 465/SSL, `false` for port 587/STARTTLS |
| `EMAIL_USER` | yes | SMTP login address |
| `EMAIL_PASS` | yes | SMTP password — for Gmail use an [App Password](https://myaccount.google.com/apppasswords), not your account password |
| `OPENAI_API_KEY` | yes | OpenAI API key for AI recipe draft and image generation |
| `OPENAI_DRAFT_MODEL` | no | Model used for recipe drafts (default: `gpt-4o-mini`) |
| `OPENAI_DRAFT_MAX_OUTPUT_TOKENS` | no | Max tokens per draft response (default: `7000`) |
| `OPENAI_DRAFT_REASONING_EFFORT` | no | Reasoning effort level: `low`, `medium`, or `high` (default: `low`) |
| `AI_REQUESTS_PER_USER_PER_DAY` | no | Per-user daily cap on AI draft requests (default: `10`) |
| `GRAFANA_ADMIN_USER` | yes | Grafana admin username |
| `GRAFANA_ADMIN_PASSWORD` | yes | Grafana admin password — change from default before deploying |

### Development

```bash
make dev    # DB in Docker + Next.js on http://localhost:3000 + Prisma Studio on :5555
```

### Production

```bash
make prod       # Full stack on https://localhost:8443
```

> For detailed setup instructions, port configuration, and troubleshooting see [docs/SETUP.md](docs/SETUP.md).

---

## Team Information

| Member | 42 Login | Role(s) | Responsibilities |
|--------|----------|---------|-----------------|
| <!-- TODO: Name --> | <!-- TODO: login --> | Product Owner | <!-- TODO: responsibilities --> |
| <!-- TODO: Name --> | <!-- TODO: login --> | Project Manager / Scrum Master | <!-- TODO: responsibilities --> |
| Markus | mstracke | Technical Lead / Developer | Environment Setup, Profile-Page, User-Search, and Friend-System |
| Jasmin | jasnguye | Developer | Authentication, account management, avatar/file upload flow, online status, and environment/setup support |

---

## Project Management

- **Task tracking:** TODO: e.g. GitHub Issues, Trello, Notion
- **Communication:** TODO: e.g. Discord, Slack
- **Meetings:** TODO: e.g. weekly standups, bi-weekly planning
- **Branching strategy:** Feature branches → PR review → Squash merge to `main`

---

## Technical Stack

| Layer | Technology | Justification |
|-------|-----------|--------------|
| Frontend | Next.js 16 App Router + React + TypeScript | TODO: justification |
| Backend | Next.js API Routes | TODO: justification |
| Database | PostgreSQL 16 | TODO: justification |
| ORM | Prisma | TODO: justification |
| AI / LLM | OpenAI API | TODO: justification |
| Styling | TODO: CSS framework | TODO: justification |
| Containerization | Docker Compose | TODO: justification |
| Reverse Proxy | nginx (TLS termination) | TODO: justification |
| Monitoring | Prometheus + Grafana | TODO: justification |

---

## Database Schema

TODO: Short paragraph describing the data model

| Model | Purpose |
|-------|---------|
| `User` | Core user account with auth, 2FA, profile, and social data |
| `Session` | Session tokens (including temporary 2FA sessions) |
| `EmailVerificationToken` | Email verification flow |
| `RecoveryCode` | 2FA backup recovery codes |
| `Friendship` | Accepted friendships (mirrored pair pattern) |
| `FriendRequest` | Open/pending friend requests |
| `Recipe` | User-created recipes |
| `RecipeIngredient` | Recipe–ingredient join with quantity, unit, and notes |
| `RecipeStep` | Ordered cooking steps |
| `RawInput` | Raw recipe text input (paste / OCR / URL) |
| `RecipeDraft` | AI-generated recipe drafts with confidence scoring |
| `Ingredient` | Master ingredient catalogue |
| `IngredientCategory` | Ingredient grouping with preferred unit dimension |
| `Unit` | Measurement units with conversion factors |
| `PreferredUnit` | Display unit selection rules per quantity range |
| `Asset` | Uploaded images (avatars, recipe photos) |
| `Dietary` | Dietary preference tags (vegan, gluten-free, …) |

> For full schema details, relationships, and field descriptions see [docs/DATABASE.md](docs/DATABASE.md).

---

## Features List

| Feature | Description | Implemented by |
|---------|-------------|---------------|
| User registration & login | Email + password auth with hashed/salted passwords | Jasmin |
| Email verification | Token-based email confirmation flow | Jasmin |
| Two-Factor Authentication | TOTP-based 2FA with recovery codes | Jasmin |
| Password change | Authenticated password update | Jasmin |
| User profiles | Avatar upload, bio, location, dietary preferences | Jasmin, Markus S. |
| User browser | Client-side search and filtering of all users | Markus S. |
| Friend requests | Send, accept, reject friend requests | Markus S. |
| Friend browser | Server-rendered view of friendships and requests | Markus S. |
| Online status | `lastSeenAt` tracking across sessions | Jasmin |
| Recipe browser | Browse, filter, and search recipes | TODO |
| Recipe creation | Create recipes with ingredients, steps, and images | TODO |
| Recipe likes | Like and save favourite recipes | TODO |
| Fridge feature | Upload fridge photo → AI extracts ingredients → recipe suggestions | TODO |
| AI recipe drafts | Parse raw text into structured recipe via OpenAI | Markus W. |
| AI image generation | Generate recipe images via OpenAI | TODO |
| Dietary preferences | Tag recipes and users with dietary labels | TODO |
| Privacy Policy & ToS | Legal pages accessible from footer | Jasmin |
| Monitoring dashboard | Prometheus + Grafana with 3 custom dashboards | TODO |
| HTTPS | nginx reverse proxy with TLS termination | TODO |
| Design system | Reusable component library (FlexibleTable, Button, …) | Markus S. |
| TODO: feature | TODO: description | TODO |

### Registration And Profile Form Rules

The backend is the source of truth for user form validation. Registration and
profile updates reuse the same server-side field validators so the same input
rules apply in both places.

- `username`: required, trimmed, 3-25 characters, only letters, numbers, dots, underscores, and hyphens are allowed
- `email`: required, trimmed, stored in lowercase, must match a basic email format, maximum 254 characters
- `name`: required, trimmed, cannot be empty, maximum 80 characters
- `dateOfBirth`: optional, must use `YYYY-MM-DD`, must be a real calendar date, and cannot be in the future
- `country`: optional, trimmed, empty strings are treated as no value, maximum 80 characters
- `city`: optional, trimmed, empty strings are treated as no value, maximum 80 characters
- `password` on registration: required and must be at least 6 characters long

This keeps validation behavior consistent and prevents a user from registering
with data that would later be rejected on the profile page.

---

## Modules

TODO: Verify which modules are claimed and confirm point total

| Module | Category | Type | Points | Justification | Implemented by |
|--------|----------|------|--------|--------------|---------------|
| Use a framework (Next.js — full-stack) | Web | Major | 2 | One language in front and backend | jasnguye, maweiss, mstracke, tdeliot |
| User interaction (friends, profile) | Web | Major | 2 | TODO | TODO |
| ORM (Prisma) | Web | Minor | 1 | All Database requests are run through prisma. Data Model created in Prisma.schema. Interaction with the SQL database without learning SQL language | jasnguye, maweiss, mstracke, tdeliot |
| Server-Side Rendering | Web | Minor | 1 | Builtin with Next.js | jasnguye, maweiss, mstracke, tdeliot |
| Advanced search | Web | Minor | 1 | TODO | TODO |
| File upload system | Web | Minor | 1 | Necessary to be able to upload pictures in different formats for Profile Pictures and Recipe showcasing | jasnguye, tdeliot |
| Standard user management | User Management | Major | 2 | Core feature of recipe app, implemented according to subject. | jasnguye, maweiss, mstracke, tdeliot |
| Two-Factor Authentication | User Management | Minor | 1 | TODO | TODO |
| LLM system interface (OpenAI) | Artificial Intelligence | Major | 2 | Fully implemented according to subject in Add Recipe (streaming handled), Partially implemented in Fridge feature and Picture generation (no streaming handled) | maweiss, tdeliot |
| Monitoring (Prometheus + Grafana) | DevOps | Major | 2 | TODO | jholterh |
| TODO: module | TODO: category | TODO | TODO | TODO | TODO |

**Total: TODO: X points** (14 required)

> See [docs/MONITORING.md](docs/MONITORING.md) for the full monitoring module documentation.

### User Interaction Module: Friend Request Management

This section describes the **friend request management** part of the user
interaction module. It intentionally does not claim the already documented
baseline feature where users can add other users as friends and see their
online status. The focus here is the lifecycle around a request before it
becomes an accepted friendship.

**Why we chose this module**

The project is built around shared recipe discovery, so social interaction
needs more than a one-click connection. A request workflow gives both users
control over their network: one user can invite, the other can accept or
reject, and the requester can still see or cancel pending outgoing requests.
This makes the friend system feel intentional instead of automatic.

**Technical challenges addressed**

- The system has to model multiple relationship states: no relation, outgoing
  request, incoming request, accepted friendship, and removed friendship.
- Accepting a request must be consistent in the database. The implementation
  creates both mirrored `Friendship` rows and removes the resolved
  `FriendRequest` rows inside one transaction, preventing half-created
  friendships or stale pending requests.
- API routes validate request bodies with Zod, check authentication and
  authorization, prevent self-requests, reject duplicate pending requests, and
  handle reverse pending requests by auto-accepting them.
- The friends page server-loads three separate datasets: accepted friendships,
  incoming requests, and outgoing requests. Each dataset is mapped into a flat
  UI shape so the page can render clear action tables with independent error
  handling.
- The UI provides separate actions for each state: accept or reject incoming
  requests, cancel outgoing requests, and remove existing friendships.

**Value added to the project**

Friend request management turns the social layer into a usable workflow. Users
can understand who is waiting for their response, which invitations they have
already sent, and which connections are already established. This reduces
confusion, avoids accidental connections, and creates a better foundation for
recipe sharing between trusted users.

**Why it deserves Major status**

This deserves **Major** status as part of the user interaction module because it
is not only a visual addition. It combines database design, transactional
server-side mutations, authenticated API routes, server-side data loading,
client-side action components, responsive table rendering, and user-facing
state management. A Minor module would usually be a narrower isolated feature;
this implementation connects persistence, backend rules, and frontend workflow
across several parts of the application.

---

## Individual Contributions

### Jasmin (jasnguye)

**Role:** Developer

- Implemented the core **authentication and account-management flow**, including registration, login, session handling, email verification, password change, and route protection. Key challenge: connecting Prisma, API routes, and UI forms into one coherent flow while keeping validation and access control consistent across frontend and backend.
- Implemented **Two-Factor Authentication (2FA)** with temporary login sessions and recovery-code support. Key challenge: extending the login flow without breaking the normal session flow, which required a separate temporary session state for users who still needed to complete 2FA verification.
- Implemented the **online-status system** based on `lastSeenAt`, heartbeat updates, and user-facing online indicators. Key challenge: making status updates feel live and reliable without causing UI flicker or inconsistent browser/server rendering.
- Implemented the **avatar and file-upload flow**, including upload preview, progress feedback, disabled states during upload, and error handling in the UI. Key challenge: providing a smooth user experience while keeping uploads safe and state transitions understandable.
- Contributed to **project setup and team enablement**, including the initial Next.js/Prisma/PostgreSQL setup, Docker and environment configuration, healthcheck improvements, and supporting documentation. Key challenge: creating a setup that stayed workable for both daily development and the final evaluation environment.

---

### Jakob (jholterh)

TODO: Role, features/modules implemented, challenges faced

---

### Markus S. (mstracke)

**Role:** Tech Lead

- In general: understand the role and the importance of the role. The faster the project moves, the more important the role of the tech lead becomes. 
- Defining coding rules and integrating format-checks
- Establish an **advanced project setup** to improve work experience during development and at the same time provide stability and easy reproducibility on production (evaluation) mode. Key challenge: Understand and address different key targets during different stages of the project (development mode vs. production mode)
- Implemented the **app routing groups** with layout defintions for each group. Key challenge: How to structure a big project like this, how to keep the project readable and components re-usable, how to consider DRY

**Role:** Developer

- Implemented the **profile-page** reachable from dashboard. Key challenge: implementation of a frontend/ and backend logic to validate the user input field usable on profile page and registration page. Key learnings: decision about where re-usable components could make sense and where not (especially communication with group members that are responsibile for parts that interfere with this one).
- Implemented the **user-browser** page as a client-side rendered search interface. Key challenge: enabling responsive filtering without full page reloads required client-side rendering so user input updates visible results directly in the browser.
- Implemented the **friend-browser** page as a server-side rendered view for existing friendships and friend-request data. Key challenge: connecting the request workflow to the database so incoming requests, outgoing requests, and accepted friendships could be loaded and handled consistently.
- Implemented the reusable **`FlexibleTable`** component together with the **`Button`** / **`ButtonLink`** components and related row-action components used by the browser views. Key challenge: responsive rendering — traditional tables break on narrow mobile screens when rows contain long emails, timestamps, and multiple action buttons. Solved with a two-layer approach: a scroll-safe desktop table with controlled column widths, plus a stacked mobile card view for the friend-browser. The final design selects one render mode per viewport, avoiding duplicate row-action trees while reusing a consistent button design.

---

### Markus W. (maweiss)

**Role:** Developer

- Implemented the **AI recipe input pipeline**: pasted text is preprocessed (HTML stripping, fraction normalisation, whitespace cleanup), deduplicated via SHA-256 hash, and submitted to OpenAI's Responses API with a strict JSON schema for structured output.
- Results stream back to the client via **Server-Sent Events** with live partial-JSON parsing, giving real-time feedback as the draft builds. The user sees the structured result — title, ingredients, steps, and any warnings — and can retry, publish, or discard.
- After generation, ingredient unit strings are resolved against the database unit catalogue before the draft is persisted.
- Includes a **heuristic fallback** parser (no API key required), per-user daily rate limiting, and input deduplication to avoid redundant API calls.
- Key challenge: designing the pipeline so streaming, unit resolution, deduplication, and error recovery all compose cleanly — each concern isolated without breaking the real-time UX.
- Designed the **recipe database schema**: `Recipe`, `RecipeIngredient`, `RecipeStep`, `RawInput`, and `RecipeDraft` models, including the two-phase draft→publish flow, the ingredient catalogue with unit resolution, and the hash-based deduplication strategy.
- Implemented **user deletion** with full cascading removal across all related tables, including uploaded assets, and the corresponding profile UI. Key challenge: ensuring no orphaned rows remain across a deeply relational schema while keeping the delete operation atomic.
- Wrote the **integration and unit test suite** covering user deletion (cascading behaviour, image cleanup) and the full recipe input pipeline (15 fixture inputs spanning edge cases: malformed fractions, OCR noise, HTML entities, non-recipe input, multilingual text).

---

### Theo (tdeliot)

TODO: Role, features/modules implemented, challenges faced

---

## Resources

### Documentation & References

TODO: List key reference docs used (Next.js, Prisma, PostgreSQL, OpenAI, Prometheus, Grafana, ...)

### AI Usage

<!-- TODO: Describe how AI tools were used in this project:
  - Which tools (GitHub Copilot, Claude, ChatGPT, ...)
  - Which tasks (code generation, debugging, documentation, ...)
  - Which parts of the project
  - How output was reviewed and validated
-->

**Jasmin (jasnguye):** TODO: Describe AI tool usage — which tools, which tasks, how output was reviewed.
General: All Pull Requests were reviewd by AI in draft-mode before assigning team-members to it. 

**Markus S. (mstracke):** AI tools (CoPilot, CODEX, ChatGpT, Claude) were used as development support throughout the project, especially in the early phase. They helped with structuring tasks, discussing design choices, checking best practices, and clarifying framework-specific questions around Next.js, React, and Prisma. AI was also used for exploratory code generation at the beginning of the project, mainly to speed up prototyping and to compare possible implementation approaches. The AI assistance was treated as guidance, not as an automatic source of final code for README, individual contributions and descriptive comment generation. All generated code and suggestions were reviewed, tested, adapted to the project structure, and integrated manually. AI was not used to produce commit-ready code without human review. 

**Jakob (jholterh):** TODO: Describe AI tool usage — which tools, which tasks, how output was reviewed.

**Markus W. (maweiss):** Used Claude Code (claude.ai/code) throughout development. Tasks included pipeline architecture design (AI recipe input, streaming, unit resolution), implementation of the recipe schema and user deletion flow, writing and reviewing the test suite, and documentation (README, individual contributions). All generated code was reviewed, tested, and integrated manually. Claude was not used to generate commit-ready code without review.

**Theo (tdeliot):** TODO: Describe AI tool usage — which tools, which tasks, how output was reviewed.
