# Validation Check Feedback

## Check

Are all forms and user inputs validated in both frontend **and** backend?

## Positive Feedback

This project gives a strong and convincing answer to that check.

For a student project, the validation work here is notably mature: the team did not rely only on browser-side checks for usability, and they also did not rely only on backend checks without considering the user experience. Instead, the code shows a clear **two-layer approach**:

- **Frontend validation for fast feedback** through `required`, `minLength`, `maxLength`, `pattern`, `type="email"`, `max` for dates, file `accept` hints, and manual `reportValidity()` for profile edits.
- **Backend validation as the real security boundary** through strict JSON parsing, type checks, shared validation helpers, Zod schemas, allow-lists for accepted fields/operators, and early `400` responses before data reaches the database.

That is exactly the mindset this check is trying to verify.

## Why This Deserves Positive Credit

The implementation is not just scattered defensive code. It is organized into reusable validation modules, which is impressive in a student codebase because it shows the team understood validation as a system, not as a one-off fix.

Examples:

- Shared frontend rules for user fields:
  - [transcendence_app/src/lib/userFieldClientRules.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/lib/userFieldClientRules.ts)
- Shared backend field validation:
  - [transcendence_app/src/lib/userFieldValidation.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/lib/userFieldValidation.ts)
  - [transcendence_app/src/lib/requestValidation.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/lib/requestValidation.ts)
- Signup validation separated cleanly from the route:
  - [transcendence_app/src/app/api/users/createUserValidation.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/createUserValidation.ts)

This separation makes the routes easier to read, easier to test, and easier to extend safely.

## Evidence From The Project

The positive assessment is supported by multiple concrete areas:

- **Authentication and profile flows** use browser-side constraints and then re-validate on the server.
  - Frontend: [SignUpForm.tsx](/home/masterix/42_projects/transcendence/transcendence_app/src/app/(auth)/registration/SignUpForm.tsx), [LogInForm.tsx](/home/masterix/42_projects/transcendence/transcendence_app/src/app/(auth)/login/LogInForm.tsx), [PasswordChangeForm.tsx](/home/masterix/42_projects/transcendence/transcendence_app/src/components/user/PasswordChangeForm.tsx), [UserDataField.tsx](/home/masterix/42_projects/transcendence/transcendence_app/src/components/user/UserDataField.tsx)
  - Backend: [users/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/route.ts), [login/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/login/route.ts), [passwordChange/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/passwordChange/route.ts), [profile/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/profile/route.ts)

- **Structured input validation** is used where payloads are more complex.
  - Zod is used for draft preparation, friendships, friend requests, and recipe publishing:
    - [drafts/prepare/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/drafts/prepare/route.ts)
    - [friend-requests/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/friend-requests/route.ts)
    - [friendships/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/friendships/route.ts)
    - [recipes/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/recipes/route.ts)

- **File and upload inputs** are validated carefully, which is often missed in student projects.
  - MIME type checks
  - file size limits
  - recipe ID sanitization
  - avatar storage key sanitization against path traversal
  - Relevant files:
    - [uploads/avatar/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/uploads/avatar/route.ts)
    - [validateUploadRequest.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/uploads/recipe/_internal/upload/validateUploadRequest.ts)
    - [sanatizeAvatarStorageKey.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/lib/sanatizeAvatarStorageKey.ts)

- **Query input is constrained by allow-lists**, which is a very good backend habit.
  - [users/control.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/control.ts)
  - [users/builders.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/builders.ts)

- **Prompt-related and AI-adjacent input is also checked**, not blindly forwarded.
  - Fridge tags are length-limited and pattern-checked, and hostile strings like `DROP TABLE`-style attempts are explicitly tested.
  - [validateInput.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/fridge/_internal/validateInput.ts)

## Security Perspective

The project shows a good understanding that **server-side validation is the important part for security**.

That is visible in several ways:

- malformed JSON is rejected
- wrong types are rejected
- empty or whitespace-only values are rejected where appropriate
- file uploads are constrained by type and size
- unsafe path segments are blocked
- user query parameters are limited to approved fields/operators
- Prisma is used for database access instead of hand-built SQL strings in application routes

This means that even if someone bypasses the frontend and sends requests directly, the backend still acts as the real gatekeeper.

## Special Note: SQL Injection Attempts

### What SQL injection is

SQL injection is an attack where a user tries to smuggle SQL commands into an input field so the database executes something unintended.

Typical examples look like:

- `' OR 1=1 --`
- `"; DROP TABLE users; --`

If an application builds SQL queries by string concatenation, these inputs can sometimes change the meaning of the query.

### Why this project is well protected against it

This project is in a good position here because the application code does **not** build database queries by manually concatenating user input into raw SQL strings. Instead, the main API code uses **Prisma query objects** such as:

- `findUnique`
- `findFirst`
- `findMany`
- `count`
- `create`
- `update`
- `deleteMany`

Examples can be seen throughout the backend:

- [transcendence_app/src/app/api/users/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/route.ts)
- [transcendence_app/src/app/api/profile/route.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/profile/route.ts)
- [transcendence_app/src/lib/validCredentials.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/lib/validCredentials.ts)

That matters because Prisma sends structured queries to the database instead of treating user input as executable SQL syntax.

There are also additional defensive choices that help:

- user query parameters are restricted by allow-lists before being mapped into Prisma filters
  - [transcendence_app/src/app/api/users/control.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/control.ts)
  - [transcendence_app/src/app/api/users/builders.ts](/home/masterix/42_projects/transcendence/transcendence_app/src/app/api/users/builders.ts)
- IDs and other expected types are validated before database access
- suspicious free-text inputs are limited by length, type, or regex depending on the route
- hostile strings are explicitly considered in tests, for example fridge tag validation rejects inputs like `tag"; DROP TABLE users;--`
  - [transcendence_app/__tests__/unit_test/api/fridge_validation.test.ts](/home/masterix/42_projects/transcendence/transcendence_app/__tests__/unit_test/api/fridge_validation.test.ts)

One fair note: there is a `prisma.$executeRawUnsafe(...)` in the maintenance script [transcendence_app/prisma/tools/wipe.mjs](/home/masterix/42_projects/transcendence/transcendence_app/prisma/tools/wipe.mjs), but that is tooling code, not the normal user-facing request path. It should still be handled carefully, but it does not weaken the overall evaluation of the web app’s runtime validation pattern.

## Special Note: XSS Attempts

### What XSS is

XSS means **Cross-Site Scripting**. It happens when an attacker manages to get HTML or JavaScript into content that is later rendered in another user's browser.

Typical payloads look like:

- `<script>alert("xss")</script>`
- `<img src=x onerror=alert(1)>`

If the application renders that content as real HTML instead of plain text, the browser may execute it.

### Why this project is reasonably protected against it

The frontend is built with React and Next.js, and that helps because React **escapes text content by default**. In practice, when user-controlled strings are rendered normally in JSX, they are treated as text, not executable HTML.

Just as important, the codebase does **not** appear to use dangerous HTML rendering helpers such as:

- `dangerouslySetInnerHTML`
- `rehypeRaw`
- `allowDangerousHtml`

That is a strong sign, because those are common ways XSS vulnerabilities get introduced.

There is also one especially relevant case in the fridge feature:

- markdown output is rendered with `react-markdown`
  - [transcendence_app/src/app/(app)/fridge/internal/RecipeResult.tsx](/home/masterix/42_projects/transcendence/transcendence_app/src/app/(app)/fridge/internal/RecipeResult.tsx)

This is positive because the component is used in a restrained way and there is no sign that raw HTML rendering is enabled. That means generated recipe text is being treated as markdown content rather than arbitrary executable HTML.

Additional project choices also reduce XSS risk:

- many input fields constrain accepted characters, length, and format before storage
- profile and auth inputs are normalized and validated on the server
- upload handling focuses on files and safe storage keys rather than trusting arbitrary paths or HTML-like payloads

So if a user tries to submit `<script>alert(1)</script>` in a normal text field, the current stack and rendering style make it much more likely to be displayed as harmless text than executed as code.

## Testing Strength

Another strong point is that the team did not stop at writing validation code; they also wrote tests for invalid input cases.

Examples include:

- whitespace-only and oversized recipe input:
  - [draftsPrepare.test.ts](/home/masterix/42_projects/transcendence/transcendence_app/__tests__/integration_test/draftsPrepare.test.ts)
- avatar path traversal / invalid storage keys:
  - [profileAvatarUrl.test.ts](/home/masterix/42_projects/transcendence/transcendence_app/__tests__/integration_test/profileAvatarUrl.test.ts)
- invalid fridge tags, unsupported MIME types, too many files, oversize files:
  - [fridge_validation.test.ts](/home/masterix/42_projects/transcendence/transcendence_app/__tests__/unit_test/api/fridge_validation.test.ts)
- invalid upload inputs:
  - [avatarUpload.test.ts](/home/masterix/42_projects/transcendence/transcendence_app/__tests__/integration_test/avatarUpload.test.ts)
  - [recipeImageUpload.test.ts](/home/masterix/42_projects/transcendence/transcendence_app/__tests__/integration_test/recipeImageUpload.test.ts)

This is especially positive for a student project because it shows the team actively thought about abuse cases, not only happy paths.

## Final Evaluation

This submission deserves positive feedback on this criterion.

It demonstrates that the team understands the difference between:

- **client-side validation for usability**
- **server-side validation for trust and security**

For a student-built Next.js application, this is a strong result. The validation is not perfect in the sense of being mathematically exhaustive across every possible route and payload, but it is clearly thoughtful, layered, reusable, and supported by tests. That is exactly the kind of engineering maturity this check should reward.
