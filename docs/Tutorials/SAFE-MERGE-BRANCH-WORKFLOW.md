# Safe “first-time merge/update with main” workflow (dedicated merge branch)

Use this when you want to incorporate the latest `main` **without risking your original feature branch**.

## Why a dedicated merge branch?
- Keeps your feature branch untouched
- Lets you resolve conflicts safely
- Lets you test before opening a PR

---

## Steps

### 1) Create a dedicated merge branch from your feature branch
```bash
git checkout <feature-branch>
git pull --ff-only origin <feature-branch>   # optional but recommended if remote exists
git checkout -b <feature-branch>/merge
```

### 2) Update remote references
```bash
git fetch origin --prune
```

### 3) Merge latest main into the merge branch (safe)
```bash
git merge origin/main
```

#### If conflicts happen
```bash
git status
# edit files to remove conflict markers
git add <fixed_files>
git commit
```

### 4) Run builds/tests
Run whatever your repo uses, e.g.:
```bash
npm test
npm run build
# or: make test
```

### 5) Push the merge branch (NOT the original feature branch)
First push (usually no force needed):
```bash
git push -u origin <feature-branch>/merge
```

### 6) Open a Pull Request
- **Base:** `main`
- **Compare:** `<feature-branch>/merge`

---

## Cleanup after merge (optional)

Delete merge branch locally:
```bash
git checkout <feature-branch>
git branch -D <feature-branch>/merge
```

Delete merge branch on origin:
```bash
git push origin --delete <feature-branch>/merge
```

---

## Key rule
**Avoid force-pushes.** If you must rewrite history, do it only on the disposable merge branch (`<feature-branch>/merge`), not your real feature branch.
