# GitHub Issue Guide

This guide provides a minimal, clean, and standard format for writing GitHub issues, suitable for both bug reports and feature requests.
**Feel free to use it to the extent that suits the issue.**

---

### **Title**

Short, descriptive summary (e.g. “Fix:Parser fails on empty body requests”)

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

---

### **Description**

Brief explanation of what’s happening or what should happen.

---

### **Steps to Reproduce / Context**

**(if applicable)**

1. Step one
2. Step two
3. See error / unexpected behavior

---

### **Expected Behavior**

What you thought would happen.

---

### **Actual Behavior**

What actually happened.

---

### **Environment**

**(optional, for technical projects)**

* OS:
* Branch / Commit:
* Compiler / Runtime:

---

### **Additional Notes**

Anything else relevant (logs, screenshots, ideas, etc.)

---

✅ **Example:**

**Title:** `CGI handler blocks indefinitely on script timeout`

**Description:**
When a CGI script exceeds its configured timeout, the request never terminates and the connection remains open.

**Steps to Reproduce:**

1. Configure `cgi_timeout 2s;`
2. Run a CGI script that sleeps for 10s
3. Observe that no timeout occurs

**Expected Behavior:**
Server should return HTTP 504 after 2s.

**Actual Behavior:**
Connection stays open indefinitely.

**Environment:**

* Ubuntu 24.04
* Commit: `a1b2c3d`
* Compiler: `g++ (C++98)`

---

---

**Note:** This format can be adapted into a GitHub issue template by creating a file at `.github/ISSUE_TEMPLATE/minimal.md` in your repository.
