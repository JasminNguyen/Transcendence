# 🧩 Pull Request Guide

A minimal and standard procedure for preparing, writing, and merging pull requests.

---

## 1. Prepare Your Branch

Before opening a PR, make sure your branch is up to date and clean:

```bash
# Switch to your feature branch
git checkout feature/my-feature

# Update with the latest main changes
git fetch origin
git rebase origin/main

✅ Resolve conflicts if they appear.
✅ Run all builds/tests and verify everything works.
✅ Optionally clean up your commit history:

```bash
git rebase -i origin/main
```

If you only need to fix your **last** commit:

```bash
git commit --amend --no-edit
git push --force-with-lease
```

---

## 2. Push and Open the Pull Request

```bash
git push origin feature/my-feature --force-with-lease
```

Then open your PR on GitHub:

* Base branch → `main`
* Compare branch → your feature branch

---

## 3. Write a Clear Pull Request

**Title**

```
Short, clear summary (e.g. "Feat:Add timeout handling to CGI module")
```

**Categories**
- **Feat**: Implementation of a new feature
- **Fix**: Bug fix
- **Docs**: Changes to the documentation
- **Refactor**: Code refactoring (e.g. renaming a variable)
- **Style**: Formatting, code comments
- **Test**: Adding missing tests, revising tests
- **Chore**: Adding requirements, changes to `.gitignore`, etc.

**Branches**
- Pattern: `category/description`
- Example: `feat/add_recipe`

**Commit Messages**
- Pattern: `category: description`
- Example: `feat: add field image to recipe-database`


**Description**

* **What:** Summary of the change
* **Why:** Reason or issue solved (`Fixes #123`)
* **How:** (Optional) short note on the approach

**Checklist**

* [ ] Builds and tests pass
* [ ] Code cleaned (no debug/log leftovers)
* [ ] Docs/comments updated (if needed)

---

## 4. Review and Merge

* Request a review from teammates
* Apply feedback and update your branch
* When approved, **use "Squash and Merge"** on GitHub

> 💡 *Squash and Merge combines all commits in the PR into one clean commit in `main`.*

After merging:

```bash
git branch -d feature/my-feature
git push origin --delete feature/my-feature
```
**Or delete directly after squash and merge on github.**

---

## 5. Quick Reference

| Command / Action         | What It Does                    | Use Case                              |
| ------------------------ | ------------------------------- | ------------------------------------- |
| `git commit --amend`     | Replace the last commit         | Small fix before pushing              |
| `git rebase origin/main` | Sync with main before merging   | Avoid conflicts                       |
| `--force-with-lease`     | Safe force-push                 | Update your branch after amend/rebase |
| **Squash and Merge**     | Combine all PR commits into one | Keep history clean                    |

---

*Last updated: 2025-10-22*

