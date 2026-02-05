# Git Conventions

## General Rules
- Create a branch for each issue (feature | fix | …)
- Create a test for CI/CD for each feature (starting as soon as it makes sense)
- Do not merge directly into `main`; always use Pull Requests

## Naming Conventions

### Categories
- **Feat**: Implementation of a new feature
- **Fix**: Bug fix
- **Docs**: Changes to the documentation
- **Refactor**: Code refactoring (e.g. renaming a variable)
- **Style**: Formatting, code comments
- **Test**: Adding missing tests, revising tests
- **Chore**: Adding requirements, changes to `.gitignore`, etc.

### Branches
- Pattern: `category/description`  
- Example: `feat/add_recipe`

### Commit Messages
- Pattern: `category: description`  
- Example: `feat: add field image to recipe-database`

## Pull Request Agreements
- Before creating a Pull Request, pull the latest changes from `main` and merge them into your feature branch
- **PR Step 1**: Create a draft Pull Request and ask AI (Copilot) to review it
- **PR Step 2**: After fixing Copilot’s findings, assign team members
- **PR Step 3**: Merge into `main` only after approval by a team member, then delete the branch (globally)

