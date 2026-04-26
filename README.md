*This project has been created as part of the 42 curriculum by jasnguye, jholterh, maweiss, mstracke, tdeliot.*

# Transcendence — AI-powered recipe management platform

A full-stack recipe app where you manage recipes, get AI suggestions from your fridge, and connect with other food lovers.

---

## Description

Transcendence is a full-stack recipe management web application built as a 42 school project by a team of five developers.

Users can register, log in with optional two-factor authentication, and manage a personal profile including dietary preferences. The core of the app is a recipe platform where users can browse, create, and like recipes. Two AI-powered features extend this: a text-to-recipe pipeline that parses raw recipe input (pasted text, URLs, OCR) into structured recipes via OpenAI, and a fridge-to-recipe feature where users upload a photo of their fridge and receive AI-generated recipe suggestions tailored to their dietary restrictions.

A social layer lets users find other members, send and manage friend requests, and track online status. The platform runs on a Next.js full-stack architecture with a PostgreSQL database accessed through Prisma, served behind an nginx reverse proxy with TLS, and monitored via Prometheus and Grafana dashboards.

### Key Features

- Email-verified registration, session-based login, TOTP two-factor authentication with recovery codes
- User profiles with avatar upload, bio, location, and dietary preferences
- Recipe creation with ingredients, steps, and images
- AI recipe drafting from raw text input (streaming via Server-Sent Events)
- Fridge-to-recipe: upload a fridge photo, get AI-generated recipe suggestions
- User browser with search and filtering
- Friend request lifecycle (send, accept, reject, cancel) with online status tracking
- Prometheus metrics and three Grafana dashboards (golden signals, containers, PostgreSQL)

---

## Instructions

### Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| 
| Node.js | 20 LTS | download from https://nodejs.org/en/download |
| pnpm | any | Enabled automatically via `corepack enable` (bundled with Node.js) |
| Docker Engine | latest | Includes `docker compose` plugin — installed by the bootstrap script |
| make | any | `sudo apt install make` |
| git | any | Installed by the bootstrap script |

On a fresh Ubuntu/Debian VM, run the bootstrap script to install all dependencies except `make`:

```bash
bash start_script.sh
sudo usermod -aG docker $USER && newgrp docker
sudo apt install make
```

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

`make dev` runs the database seed automatically. The seed is needed to show recipes on the landing page and to provide dietary preferences in profile forms.

### Production

```bash
make prod       # Full stack on https://localhost:8443
make prod-seed  # Populate demo recipes and dietary preferences
```

> HTTPS compliance note: For evaluation/production, use `https://localhost:8443` (including `/grafana`). Internal container traffic (for example nginx -> app/db/exporters) may stay unencrypted by project rules. Any optional tooling endpoint that is plain HTTP (for example Prisma Studio on `:5555`) is dev/tools-only and not part of the external production entrypoint.

> For detailed setup instructions, port configuration, and troubleshooting see [docs/SETUP.md](docs/SETUP.md).

### Logging

`logger.*` in `src/lib/logger.ts` replaces `console.*`. In dev it prints to the browser/server console. In prod it stays silent client-side and writes structured JSON lines to stderr server-side. View prod errors with:

```bash
docker logs node_container 2>&1 | grep '"level":"error"' | jq
```

---

## Team Information

| Member | 42 Login | Role(s) | Responsibilities |
|--------|----------|---------|-----------------|
| theo   | tdeliot  | Product Owner/ Developer | Choose next implemented feature|
| Jakob  | jholterh | Developer | Monitoring stack (Prometheus + Grafana), HTTPS via nginx, structured production logging |
| Markus W. | maweiss | Project Manager / Developer | PM + Dev: task tracking, scope decisions, AI recipe pipeline, DB schema, user deletion |
| Markus S. | mstracke | Technical Lead / Developer | Environment Setup, Profile-Page, User-Search, and Friend-System |
| Jasmin | jasnguye | Developer | Authentication, account management, avatar/file upload flow, online status, and environment/setup support |

---

## Project Management

- **Task tracking:** GitHub Issues
- **Communication:** Slack
- **Meetings:** Monday 15-minute check-ins + Wednesday 2-hour working sessions
- **Branching strategy:** Feature branches → PR review → squash merge to `main`

---

## Technical Stack

| Layer | Technology | Justification |
|-------|-----------|--------------|
| Frontend | Next.js 16 App Router + React + TypeScript | Single framework for both SSR and CSR; type safety across the stack |
| Backend | Next.js API Routes | Collocates frontend and backend in one codebase and deployment |
| Database | PostgreSQL 16 | Robust relational DB with strong support for complex joins and constraints |
| ORM | Prisma | Type-safe queries, auto-generated migrations, and readable schema definition |
| AI / LLM | OpenAI API | Best-in-class vision and text models for recipe parsing and fridge analysis |
| Styling | Tailwind CSS v4 | Utility-first; no context switching between CSS files and components |
| Containerization | Docker Compose | Reproducible multi-service setup for both dev and prod environments |
| Reverse Proxy | nginx (TLS termination) | Handles HTTPS termination cleanly without touching the app layer |
| Monitoring | Prometheus + Grafana | Industry-standard metrics stack; dashboards require no custom code |

---

## Database Schema

The schema is centred around `User`, which connects to auth models (`Session`, `EmailVerificationToken`, `RecoveryCode`) and social models (`Friendship`, `FriendRequest`). Recipes are composed of `RecipeIngredient` and `RecipeStep` records, with ingredients drawn from a shared catalogue (`Ingredient`, `IngredientCategory`, `Unit`, `PreferredUnit`). The AI pipeline adds `RawInput` and `RecipeDraft` to track the draft-to-publish flow. `Asset` handles uploaded images and `Dietary` tags users and recipes with dietary preferences.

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
| Recipe browser | Browse, filter, and search recipes | Theo |
| Recipe creation | Create recipes with ingredients, steps, and images | Main feature, make life easy | Markus
| Recipe likes | Like and save favourite recipes | Theo |
| Fridge feature | Upload fridge photo → AI extracts ingredients → recipe suggestions | Theo |
| AI recipe drafts | Parse raw text into structured recipe via OpenAI | Markus W. |
| AI image generation | Generate recipe images via OpenAI | Theo |
| Dietary preferences | Tag recipes and users with dietary labels | Theo |
| Privacy Policy & ToS | Legal pages accessible from footer | Jasmin |
| Monitoring dashboard | Prometheus + Grafana with 3 custom dashboards | Jakob |
| HTTPS | nginx reverse proxy with TLS termination | Jakob |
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
| Advanced search | Web | Minor | 1 | Usefull for recipes | tdeliot |
| File upload system | Web | Minor | 1 | Necessary to be able to upload pictures in different formats for Profile Pictures and Recipe showcasing | jasnguye, tdeliot |
| Standard user management | User Management | Major | 2 | Core feature of recipe app, implemented according to subject. | jasnguye, maweiss, mstracke, tdeliot |
| Two-Factor Authentication | User Management | Minor | 1 | TOTP-based second factor integrated into the login flow, with QR-code setup, temporary pre-verification sessions, backend validation for 6-digit codes, and recovery codes for account access if the authenticator is lost. | jasnguye |
| LLM system interface (OpenAI) | Artificial Intelligence | Major | 2 | Fully implemented according to subject in Add Recipe (streaming handled), Partially implemented in Fridge feature and Picture generation (no streaming handled) | maweiss, tdeliot |
| Monitoring (Prometheus + Grafana) | DevOps | Major | 2 | Subject-listed DevOps module providing full-stack observability: 5 Prometheus scrape targets (app, postgres-exporter, nginx-exporter, cAdvisor, Prometheus), 3 auto-provisioned Grafana dashboards, and 7 alerting rules. Chosen because the deployment spans multiple containers (app, db, nginx, exporters) and needs one place to answer "is anything on fire?". See [docs/MONITORING.md](docs/MONITORING.md). | jholterh |
| Friend Request Management | Module of choice | Major | 2 | Full friend-request lifecycle with pending, accept, reject/cancel, and management UI. See [docs/FRIENDS.md](docs/FRIENDS.md). | mstracke |
| TODO: module | TODO: category | TODO | TODO | TODO | TODO |

**Total: TODO: X points** (14 required)

> See [docs/MONITORING.md](docs/MONITORING.md) for the full monitoring module documentation.
> See [docs/FRIENDS.md](docs/FRIENDS.md) for the full Friend Request Management module documentation.

---

## Individual Contributions

### Jasmin (jasnguye)

**Role:** Developer

- Implemented the core **authentication and account-management flow**, including registration, login, session handling, email verification, password change, and route protection. Key challenge: connecting Prisma, API routes, and UI forms into one coherent flow while keeping validation and access control consistent across frontend and backend.
- Implemented **Two-Factor Authentication (2FA)** with temporary login sessions and recovery-code support. Key challenge: extending the login flow without breaking the normal session flow, which required a separate temporary session state for users who still needed to complete 2FA verification.
- Implemented the **online-status system** based on `lastSeenAt`, heartbeat updates, and user-facing online indicators. Key challenge: making status updates feel live and reliable without causing UI flicker or inconsistent browser/server rendering.
- Implemented the **avatar and file-upload flow**, including upload preview, progress feedback, disabled states during upload, and error handling in the UI. Key challenge: providing a smooth user experience while keeping uploads safe and state transitions understandable.
- Contributed to **project setup and team enablement**, including the initial Next.js/Prisma/PostgreSQL setup, Docker and environment configuration, and supporting documentation. Key challenge: creating a setup that stayed workable for both daily development and the final evaluation environment.

---

### Jakob (jholterh)

**Role:** Developer

- Implemented the **Monitoring module** (Prometheus + Grafana) as a full-stack observability layer: 5 scrape targets (app, postgres-exporter, nginx-exporter, cAdvisor, Prometheus itself) and 3 auto-provisioned Grafana dashboards (Golden Signals, PostgreSQL, Container Resources). Key challenge: designing the dashboards around operational questions ("is anything on fire?") rather than dumping every available metric into a panel.
- Set up the **nginx reverse proxy with TLS termination**: HTTPS on port 443 with auto-generated self-signed certs, HTTP→HTTPS redirect, and unified routing for both the Next.js app and Grafana under one origin. Key challenge: keeping the healthcheck, the HTTP-to-HTTPS redirect, and Grafana Live's WebSocket upgrades working together — each one broke a different assumption the others relied on.
- Added **custom application metrics** via `prom-client` (login/signup counters, production error counter) and the **structured JSON logger** in `src/lib/logger.ts` that replaces `console.*`. Key challenge: counting errors and capturing logs without polluting client bundles or leaking output in the browser — solved with a thin wrapper that writes JSON to stderr server-side and stays silent client-side.
- Defined **7 Prometheus alerting rules** (TargetDown, AppDown, PostgresDown, HighNginxErrorRate, HighDatabaseConnections, HighContainerMemory, HighEventLoopLag) wired into Grafana's alerting UI so dashboards and alerts share one source of truth.

---

### Markus S. (mstracke)

**Role:** Tech Lead

- In general: understand the role and the importance of the role. The faster the project moves, the more important the role of the tech lead becomes. 
- Defining coding rules and integrating format-checks
- Establish an **advanced project setup** to improve work experience during development and at the same time provide stability and easy reproducibility on production (evaluation) mode. Key challenge: Understand and address different key targets during different stages of the project (development mode vs. production mode)
- Implemented the **app routing groups** with layout definitions for each group. Key challenge: How to structure a big project like this, how to keep the project readable and components re-usable, how to consider DRY

**Role:** Developer

- Implemented the **profile-page** reachable from dashboard. Key challenge: implementation of a frontend/ and backend logic to validate the user input field usable on profile page and registration page. Key learnings: decision about where re-usable components could make sense and where not (especially communication with group members that are responsible for parts that interfere with this one).
- Implemented the **user-browser** page as a client-side rendered search interface. Key challenge: enabling responsive filtering without full page reloads required client-side rendering so user input updates visible results directly in the browser.
- Implemented the **friend-browser** page as a server-side rendered view for existing friendships and friend-request data. Key challenge: connecting the request workflow to the database so incoming requests, outgoing requests, and accepted friendships could be loaded and handled consistently.
- Implemented the reusable **`FlexibleTable`** component together with the **`Button`** / **`ButtonLink`** components and related row-action components used by the browser views. Key challenge: responsive rendering — traditional tables break on narrow mobile screens when rows contain long emails, timestamps, and multiple action buttons. Solved with a two-layer approach: a scroll-safe desktop table with controlled column widths, plus a stacked mobile card view for the friend-browser. The final design selects one render mode per viewport, avoiding duplicate row-action trees while reusing a consistent button design.

---

### Markus W. (maweiss)

**Role:** Project Manager/Scrum Master

- Ran task tracking on GitHub Issues across five people working in parallel.
- Set up the meeting rhythm: 15-minute Monday check-in, 2-hour Wednesday working session.
- Pushed the team to make tradeoffs explicit when scope or design decisions were unclear, so we picked a direction instead of drifting.
- Asked the uncomfortable questions about scope, dependencies, and gaps in the spec before they turned into blockers.
- Made the calls on what to cut or defer when the timeline didn't fit.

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

**Role:** Developer

- Implemented the **fridge-to-recipe** page: users upload photos of their fridge and receive an AI-generated recipe via OpenAI's vision API. Includes image upload with preview, time preference and tag selection, and streamed recipe display. Added full server-side validation (file count, MIME type, size, input sanitisation against prompt injection) and an in-memory per-user rate limiter (2 generations per hour).
- Implemented **email verification** for new accounts: sends a tokenised link on registration, validates and expires the token on click, and gates login behind verified status.
- Implemented the **user dashboard**: aggregates the user's published recipes, liked recipes, and profile information in a single authenticated view.
- Implemented the **landing page**: public-facing entry point presenting the product.
- Implemented the **recipe GET endpoint with search**: query-based filtering and sorting of the recipe catalogue, exposed via a structured API consumed by the search bar UI.
- Implemented the **recipe listing and presentation**: card-based display of recipe results with ingredient and step previews.
- Implemented **recipe likes**: authenticated users can like and unlike recipes, with counts reflected in real time.
- Integrated **user dietary restrictions** into the recipe generation model: the fridge prompt builder reads the user's saved dietary preferences from the database and injects them as hard constraints into the OpenAI prompt.
- Set up and stabilised the **Jest test infrastructure**, ensuring the unit and integration test suite runs reliably across the team.

---

## Resources

### Documentation & References

- [Next.js App Router](https://nextjs.org/docs/app)
- [Prisma ORM](https://www.prisma.io/docs)
- [PostgreSQL 16](https://www.postgresql.org/docs/16/)
- [OpenAI API](https://platform.openai.com/docs)
- [Prometheus](https://prometheus.io/docs/introduction/overview/)
- [Grafana](https://grafana.com/docs/grafana/latest/)
- [Tailwind CSS v4](https://tailwindcss.com/docs)
- [Docker Compose](https://docs.docker.com/compose/)

### AI Usage

<!-- TODO: Describe how AI tools were used in this project:
  - Which tools (GitHub Copilot, Claude, ChatGPT, ...)
  - Which tasks (code generation, debugging, documentation, ...)
  - Which parts of the project
  - How output was reviewed and validated
-->

**Jasmin (jasnguye):** Used AI tools, including ChatGPT/Codex, for design and architecture choices, for planning and development support. Also used for concept clarification, syntax errors and and general guidance. 
General: All Pull Requests were reviewed by AI in draft-mode before assigning team-members to it. 

**Markus S. (mstracke):** AI tools (Copilot, CODEX, ChatGpT, Claude) were used as development support throughout the project, especially in the early phase. They helped with structuring tasks, discussing design choices, checking best practices, and clarifying framework-specific questions around Next.js, React, and Prisma. AI was also used for exploratory code generation at the beginning of the project, mainly to speed up prototyping and to compare possible implementation approaches. The AI assistance was treated as guidance, not as an automatic source of final code for README, individual contributions and descriptive comment generation. All generated code and suggestions were reviewed, tested, adapted to the project structure, and integrated manually. AI was not used to produce commit-ready code without human review. 

**Jakob (jholterh):** Claude Code (claude.ai/code) was used as development support during the monitoring and infrastructure work — mainly for discussing configuration choices, checking best practices around Prometheus, Grafana and nginx, and drafting initial config snippets. The AI assistance was treated as guidance; all generated code was reviewed, tested, and adapted manually before being integrated.

**Markus W. (maweiss):** Used Claude Code (claude.ai/code) during development for implementation support on the AI recipe pipeline, the recipe schema, and the user deletion flow, as well as for test writing and documentation drafts. Architecture and design decisions were made independently. All AI-assisted code was read, tested, and adjusted before it was committed.


**Theo (tdeliot):** Used Claude Code (claude.ai/code) during development. Tasks included server-side input validation for the fridge route (file type, size, count, prompt injection protection), in-memory rate limiting, unit test writing, UI fixes (tag truncation, responsive layout), and debugging (nginx healthcheck, JSON parse errors, Docker/Makefile issues). All generated code was reviewed and tested before integration.
