# Transcendence — Remaining Setup & Documentation

## Done

- [x] `.gitignore` — `.env` and `CREDENTIALS.md` ignored
- [x] `.env` untracked (`git rm --cached`), formatted to match `.env.example`
- [x] `.env.example` created
- [x] `CREDENTIALS.md` created locally (gitignored)
- [x] `docker-compose.prod.yml` — hardened (no hardcoded passwords, least privilege, dummy build ARG)
- [x] `docker-compose.dev.yml` — `POSTGRES_PASSWORD` from env instead of hardcoded
- [x] `Makefile` — `--env-file .env` on both `COMPOSE_DEV` and `COMPOSE_PROD`
- [x] `scripts/wait-for-db.sh` — `--env-file .env` added
- [x] `.github/workflows/ci.yml` — `cp .env.example .env` step added
- [x] `GRAFANA_ADMIN_USER` moved to env, no fallback default

---

## Remaining

### Operational

- [ ] **1. Rotate OpenAI API key**
  platform.openai.com/api-keys → revoke current → generate new → update `.env` + `CREDENTIALS.md`

- [ ] **2. Rotate Gmail app password**
  myaccount.google.com/apppasswords → revoke → generate new → update `.env` + `CREDENTIALS.md`

- [ ] **3. Commit all changes**
  - `.gitignore`
  - `.env` deletion (staged via `git rm --cached`)
  - `.env.example`
  - `docker/docker-compose.dev.yml`
  - `docker/docker-compose.prod.yml`
  - `Makefile`
  - `scripts/wait-for-db.sh`
  - `.github/workflows/ci.yml`

- [ ] **4. Optional — Scrub git history**
  Removes `.env` and all committed secrets from every past commit.
  **Destructive — coordinate with team first, everyone must re-clone after.**
  ```bash
  # Install: pip install git-filter-repo
  git filter-repo --path .env --invert-paths
  git push --force-with-lease origin main
  ```
  After pushing: all teammates run `git clone` fresh. Old clones are poisoned.

- [ ] **5. Share `CREDENTIALS.md` with team via Signal**
  Each teammate: save values to personal `.env` and password manager.
  Delete thread after everyone confirms.

---

### Documentation

- [ ] **6. Write `docs/SETUP.md`**
  - Design principles (dev vs prod stack)
  - Prerequisites: Node 20.19, pnpm 10.6.1, Docker, make
  - Env setup: `cp .env.example .env`, fill secrets from `CREDENTIALS.md`
  - `DATABASE_URL` note: dev only, `make prod` ignores it
  - First-time setup + daily workflow
  - Production: `make prod` — just `.env` + containers, no server config
  - Port table: 3000, 5432, 5555, 8080, 8443, 9090, 8443/grafana
  - VirtualBox/VM access (42 evaluation)
  - Troubleshooting

- [ ] **7. Fill `README.md` TODOs**
  - Line 1: team logins
  - Line 3–5: subtitle + tagline
  - Lines 10–16: description + key features
  - Lines 22–23: prerequisites (brief, link to SETUP.md)
  - Lines 25–29: env setup (cp + link to SETUP.md)
  - Lines 56–58: remaining team member rows
  - Lines 67–69: task tracking / communication / meetings
  - Lines 78–86: tech stack justification column
  - Lines 91–92: database schema paragraph
  - Lines 133–142: feature table — missing `Implemented by` + rows
  - Lines 152–164: modules table — justification + implemented-by + point total
  - Lines 175–190: individual contributions (remaining members)
  - Lines 218–227: resources + AI usage

- [ ] **8. Optional — `docs/ENV.md`**
  Variable index, `POSTGRES_PASSWORD` → `DATABASE_URL` relationship, `DATABASE_URL` dev-only note, rotation instructions.
