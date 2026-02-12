# Updating a Feature Branch with New Changes from `main`

This guide shows **exactly** how to bring the latest changes from `main` into your feature branch **that was created from `main`**.

---

## Terms used

- **`main`**: the primary branch (usually protected).
- **feature branch**: your working branch derived from `main` (e.g. `feature/my-work`).
- **`origin`**: the default name for the remote repository.

---

## Step 0: Check where you are

```bash
git status
git branch --show-current
```

Make sure you know the name of your feature branch.

---

## Step 1: Always fetch the newest remote state

Fetch updates from the remote without changing your working tree:

```bash
git fetch origin
```

After this, the newest remote main is available as:

- `origin/main`

---

## Option A (recommended): Rebase your feature branch onto the latest `main`

**What it does:** moves your feature commits to sit on top of the newest `origin/main`.  
**Result:** clean, linear history (no merge commit), but it **rewrites history** of your feature branch.

### A1) Rebase

```bash
git checkout <your-feature-branch>
git rebase origin/main
```

Example:

```bash
git checkout feature/my-work
git rebase origin/main
```

### A2) If you hit conflicts

Git will stop and tell you which files conflict.

1. Open the conflicted files and resolve them.
2. Mark them as resolved:

```bash
git add <resolved-file-1> <resolved-file-2>
```

3. Continue the rebase:

```bash
git rebase --continue
```

Repeat until Git finishes.

### A3) If you want to abort the rebase

```bash
git rebase --abort
```

### A4) Push after a rebase (if your branch is already on the remote)

Because rebase rewrites commit history, a normal push may be rejected. Use the safe force push:

```bash
git push --force-with-lease
```

> `--force-with-lease` protects you from overwriting someone else’s work on the remote branch.

---

## Option B: Merge `main` into your feature branch

**What it does:** creates a merge commit that combines `origin/main` into your feature branch.  
**Result:** no history rewrite (safer for shared branches), but the history becomes non-linear.

### B1) Merge

```bash
git checkout <your-feature-branch>
git merge origin/main
```

Example:

```bash
git checkout feature/my-work
git merge origin/main
```

### B2) If you hit conflicts

1. Resolve conflicts in the files.
2. Mark them as resolved:

```bash
git add <resolved-files>
```

3. Finish the merge (only if Git didn’t auto-create a commit):

```bash
git commit
```

4. Push:

```bash
git push
```

---

## Which option should you use?

Use **Rebase (Option A)** if:

- it’s mostly your branch,
- you want a clean linear history,
- your team prefers rebasing.

Use **Merge (Option B)** if:

- multiple people share the same feature branch,
- you want to avoid rewriting history,
- your team prefers merge commits.

---

## Quick copy-paste recipes

### Clean history (rebase)

```bash
git fetch origin
git checkout <your-feature-branch>
git rebase origin/main
# resolve conflicts if needed:
#   edit files
#   git add <files>
#   git rebase --continue
git push --force-with-lease
```

### No history rewrite (merge)

```bash
git fetch origin
git checkout <your-feature-branch>
git merge origin/main
# resolve conflicts if needed:
#   edit files
#   git add <files>
#   git commit
git push
```
