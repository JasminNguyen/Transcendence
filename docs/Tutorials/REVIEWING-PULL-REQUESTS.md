# Guide: Reviewing Pull Requests in Git

This guide explains how to effectively review a pull request (PR) in Git by **checking what would happen if that PR were merged**, both in code and behavior.

---

### 🧭 1. Concept: What You’re Reviewing

A PR is a request to merge changes from one branch (usually a feature branch) into another (usually `main` or `develop`).
Your job is to review:

* **The diff** (what changed)
* **The context** (why it changed)
* **The integration result** (what the project would look like *after* merging)

---

### 🧩 2. See the PR diff on GitHub (most common)

On GitHub:

1. Go to the **Pull Requests** tab → open the PR.
2. Click the **“Files changed”** tab → you see the diff.
3. You can comment inline, approve, or request changes.

That’s the **simplest view**, but it doesn’t actually build or run the result.

---

### 💻 3. Check out the PR locally (to test or build)

If you want to **see the actual code state as it would be after merging**, do this locally:

#### Option A: Fetch the PR merge result (recommended)

GitHub automatically creates a *merge commit preview* for every PR.

```bash
git fetch origin pull/<PR_NUMBER>/merge:pr-<PR_NUMBER>
git checkout pr-<PR_NUMBER>
```

Now your local branch `pr-<PR_NUMBER>` contains **exactly** what the target branch would look like *after* merging that PR.

You can now:

```bash
make && ./run_tests   # or whatever your build/test command is
```

#### Option B: Manually simulate the merge

If you want to manually test the merge:

```bash
# Start from the target branch
git checkout main
git pull origin main

# Merge the PR branch
git merge origin/<branch_name>
```

If conflicts appear, that’s what would happen during an actual merge.

---

### 🔍 4. Verify integration (build, tests, etc.)

Once you’re in the merge result:

* Run all build/tests.
* Check lint/style.
* Try running the application if relevant.

---

### 🧠 5. Review Checklist

| Area             | What to Check                                |
| ---------------- | -------------------------------------------- |
| **Code Quality** | Is the code clean, readable, and consistent? |
| **Correctness**  | Do the changes do what the description says? |
| **Tests**        | Are there adequate tests? Do they pass?      |
| **Docs**         | README/config/docs updated if necessary?     |
| **Impact**       | Does it break API, config, or dependencies?  |

---

### 🗣️ 6. Finish the Review

On GitHub:

* **Approve** if everything’s fine.
* **Comment** if minor issues.
* **Request changes** if blocking issues exist.

Optionally, you can **mark conversations as resolved** and **re-review** after updates.

---

If you want, I can give you a small bash alias that fetches and checks out any PR by number automatically (e.g. `pr 42 → fetch & checkout PR #42`).
Would you like that?
