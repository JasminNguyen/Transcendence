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

## Option A (recommended): Merge `main` into your feature branch

**What it does:** creates a merge commit that combines `origin/main` into your feature branch.  
**Result:** no history rewrite (safer for shared branches), but the history becomes non-linear.

### A1) Merge

```bash
git checkout <your-feature-branch>
git merge origin/main
```

Example:

```bash
git checkout feature/my-work
git merge origin/main
```

### A2) If you hit conflicts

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

## Option B (only if your branch is not shared): Rebase onto the latest `main`

**What it does:** moves your feature commits to sit on top of the newest `origin/main`.  
**Result:** clean, linear history (no merge commit), but it **rewrites history** of your feature branch.

**Only do this if** no one else has pulled your branch and you are OK rewriting history.

### B1) Rebase

```bash
git checkout <your-feature-branch>
git rebase origin/main
```

Example:

```bash
git checkout feature/my-work
git rebase origin/main
```

### B2) If you hit conflicts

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

### B3) If you want to abort the rebase

```bash
git rebase --abort
```

### B4) Push after a rebase (if your branch is already on the remote)

Because rebase rewrites commit history, a normal push may be rejected. Use the safe force push:

```bash
git push --force-with-lease
```

> `--force-with-lease` protects you from overwriting someone else’s work on the remote branch.

---

## Quick copy-paste recipes

### Safe (merge)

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

### Clean history (rebase, only if unshared)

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
