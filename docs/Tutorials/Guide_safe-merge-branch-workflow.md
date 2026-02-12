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

### 3) Rebase the merge branch onto latest main
```bash
git rebase origin/main
```

#### If conflicts happen
```bash
git status
# edit files to remove conflict markers
git add <fixed_files>
git rebase --continue
```

#### If you need to abort the rebase
```bash
git rebase --abort
```

### 4) Run builds/tests
Run whatever your repo uses, e.g.:
```bash
npm test
npm run build
# or: make test
```

### 5) Optional: clean up commits (interactive rebase)
Only if you want to squash/reword commits **on the merge branch**:
```bash
git rebase -i origin/main
```

### 6) Push the merge branch (NOT the original feature branch)
First push (usually no force needed):
```bash
git push -u origin <feature-branch>/merge
```

If you already pushed this merge branch before and rebased again (history rewrite):
```bash
git push --force-with-lease
```

### 7) Open a Pull Request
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
**Only force-push the disposable merge branch** (`<feature-branch>/merge`), not your real feature branch.
