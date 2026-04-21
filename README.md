*This project has been created as part of the 42 curriculum by <!-- TODO: login1 -->, <!-- TODO: login2 -->, <!-- TODO: login3 -->, <!-- TODO: login4 -->.*

# Transcendence — <!-- TODO: Project subtitle -->

<!-- TODO: One-sentence tagline -->

---

## Description

<!-- TODO: 2-3 paragraphs: what the app is, what problem it solves, what makes it unique -->

### Key Features

<!-- TODO: Bullet list of main features (auth, recipes, fridge AI, friends, monitoring, ...) -->

---

## Instructions

### Prerequisites

<!-- TODO: List required software + versions (Node.js, Docker, make, pnpm, ...) -->

### Environment Setup

```bash
cp .env.example .env
# Fill in the required values (see .env.example for reference)
```

<!-- TODO: List the required .env variables and what they do -->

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

<!-- TODO: Fill in all team members -->

| Member | 42 Login | Role(s) | Responsibilities |
|--------|----------|---------|-----------------|
| <!-- TODO: Name --> | <!-- TODO: login --> | Product Owner | <!-- TODO: responsibilities --> |
| <!-- TODO: Name --> | <!-- TODO: login --> | Project Manager / Scrum Master | <!-- TODO: responsibilities --> |
| Markus | mstracke | Technical Lead / Developer | Environment Setup, Profile-Page, User-Search, and Friend-System |
| Jasmin | jasnguye | Developer | Authentication, account management, avatar/file upload flow, online status, and environment/setup support |

---

## Project Management

<!-- TODO: Describe how the team organized work -->

- **Task tracking:** <!-- TODO: e.g. GitHub Issues, Trello, Notion -->
- **Communication:** <!-- TODO: e.g. Discord, Slack -->
- **Meetings:** <!-- TODO: e.g. weekly standups, bi-weekly planning -->
- **Branching strategy:** Feature branches → PR review → Squash merge to `main`

---

## Technical Stack

| Layer | Technology | Justification |
|-------|-----------|--------------|
| Frontend | Next.js 16 App Router + React + TypeScript | <!-- TODO: justification --> |
| Backend | Next.js API Routes | <!-- TODO: justification --> |
| Database | PostgreSQL 16 | <!-- TODO: justification --> |
| ORM | Prisma | <!-- TODO: justification --> |
| AI / LLM | OpenAI API | <!-- TODO: justification --> |
| Styling | <!-- TODO: CSS framework --> | <!-- TODO: justification --> |
| Containerization | Docker Compose | <!-- TODO: justification --> |
| Reverse Proxy | nginx (TLS termination) | <!-- TODO: justification --> |
| Monitoring | Prometheus + Grafana | <!-- TODO: justification --> |

---

## Database Schema

<!-- TODO: Short paragraph describing the data model -->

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

<!-- TODO: Complete the table — add all features, descriptions, and attribution -->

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
| Recipe browser | Browse, filter, and search recipes | <!-- TODO --> |
| Recipe creation | Create recipes with ingredients, steps, and images | <!-- TODO --> |
| Recipe likes | Like and save favourite recipes | <!-- TODO --> |
| Fridge feature | Upload fridge photo → AI extracts ingredients → recipe suggestions | <!-- TODO --> |
| AI recipe drafts | Parse raw text/URL/OCR into structured recipe via OpenAI | <!-- TODO --> |
| AI image generation | Generate recipe images via OpenAI | <!-- TODO --> |
| Dietary preferences | Tag recipes and users with dietary labels | <!-- TODO --> |
| Privacy Policy & ToS | Legal pages accessible from footer | Jasmin |
| Monitoring dashboard | Prometheus + Grafana with 3 custom dashboards | <!-- TODO --> |
| HTTPS | nginx reverse proxy with TLS termination | <!-- TODO --> |
| Design system | Reusable component library (FlexibleTable, Button, …) | Markus S. |
| <!-- TODO --> | <!-- TODO --> | <!-- TODO --> |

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

<!-- TODO: Verify which modules are claimed and confirm point total -->

| Module | Category | Type | Points | Justification | Implemented by |
|--------|----------|------|--------|--------------|---------------|
| Use a framework (Next.js — full-stack) | Web | Major | 2 | <!-- TODO --> | <!-- TODO --> |
| User interaction (friends, profile) | Web | Major | 2 | <!-- TODO --> | <!-- TODO --> |
| ORM (Prisma) | Web | Minor | 1 | <!-- TODO --> | <!-- TODO --> |
| Server-Side Rendering | Web | Minor | 1 | <!-- TODO --> | <!-- TODO --> |
| Advanced search | Web | Minor | 1 | <!-- TODO --> | <!-- TODO --> |
| File upload system | Web | Minor | 1 | <!-- TODO --> | <!-- TODO --> |
| Standard user management | User Management | Major | 2 | <!-- TODO --> | <!-- TODO --> |
| Two-Factor Authentication | User Management | Minor | 1 | <!-- TODO --> | <!-- TODO --> |
| LLM system interface (OpenAI) | Artificial Intelligence | Major | 2 | <!-- TODO --> | <!-- TODO --> |
| Monitoring (Prometheus + Grafana) | DevOps | Major | 2 | <!-- TODO --> | <!-- TODO --> |
| <!-- TODO --> | <!-- TODO --> | <!-- TODO --> | <!-- TODO --> | <!-- TODO --> | <!-- TODO --> |

**Total: <!-- TODO: X --> points** (14 required)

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

<!-- TODO: Add a section for every team member -->
### <!-- TODO: Member name (login) -->

<!-- TODO: Role: ... -->

<!-- TODO: Describe features/modules implemented, challenges faced, how they were overcome -->

---

### <!-- TODO: Member name (login) -->

<!-- TODO -->

---

### <!-- TODO: Member name (login) -->

### Jasmin (jasnguye)

**Role:** Developer

- Implemented the core **authentication and account-management flow**, including registration, login, session handling, email verification, password change, and route protection. Key challenge: connecting Prisma, API routes, and UI forms into one coherent flow while keeping validation and access control consistent across frontend and backend.
- Implemented **Two-Factor Authentication (2FA)** with temporary login sessions and recovery-code support. Key challenge: extending the login flow without breaking the normal session flow, which required a separate temporary session state for users who still needed to complete 2FA verification.
- Implemented the **online-status system** based on `lastSeenAt`, heartbeat updates, and user-facing online indicators. Key challenge: making status updates feel live and reliable without causing UI flicker or inconsistent browser/server rendering.
- Implemented the **avatar and file-upload flow**, including upload preview, progress feedback, disabled states during upload, and error handling in the UI. Key challenge: providing a smooth user experience while keeping uploads safe and state transitions understandable.
- Contributed to **project setup and team enablement**, including the initial Next.js/Prisma/PostgreSQL setup, Docker and environment configuration, healthcheck improvements, and supporting documentation. Key challenge: creating a setup that stayed workable for both daily development and the final evaluation environment.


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

## Resources

### Documentation & References

<!-- TODO: List key reference docs used (Next.js, Prisma, PostgreSQL, OpenAI, Prometheus, Grafana, ...) -->

### AI Usage

General: All Pull Requests were reviewd by AI in draft-mode before assigning team-members to it. 

Markus S. (mstracke): AI tools (CoPilot, CODEX, ChatGpT, Claude) were used as development support throughout the project, especially in the early phase. They helped with structuring tasks, discussing design choices, checking best practices, and clarifying framework-specific questions around Next.js, React, and Prisma. AI was also used for exploratory code generation at the beginning of the project, mainly to speed up prototyping and to compare possible implementation approaches. The AI assistance was treated as guidance, not as an automatic source of final code. All generated code and suggestions were reviewed, tested, adapted to the project structure, and integrated manually. AI was not used to produce commit-ready code without human review. 


<!-- TODO: Describe how AI tools were used in this project:
  - Which tools (GitHub Copilot, Claude, ChatGPT, ...)
  - Which tasks (code generation, debugging, documentation, ...)
  - Which parts of the project
  - How output was reviewed and validated
-->
