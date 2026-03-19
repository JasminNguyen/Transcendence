# Plan: My Drafts listing + Save for later

## Context

When AI parsing fails (or succeeds), users land on the draft detail page with no way to leave and come back later. The draft is already persisted in the DB, but there's no listing to navigate back to it. This adds a "Save for later" button on the draft detail page and a "My Drafts" listing page reachable from the dashboard.

---

## Files to create

### `src/app/(app)/recipeInput/drafts/page.tsx` (new — server component)

Auth gate via `checkUserLoggedIn()`. Prisma query filtered by ownership:

```typescript
const drafts = await prisma.recipeDraft.findMany({
  where: { rawInput: { createdById: user.id } },
  orderBy: { createdAt: "desc" },
  select: { id: true, createdAt: true, confidence: true, issues: true, draft: true },
});
```

Cast `draft` as `DraftRecipe` and `issues` as `DraftIssue[]` — both already exported from `src/lib/recipe/draftGenerator.types.ts`.

Each row shows:
- Title (`draft.meta.title ?? "Untitled recipe"`)
- Created date (`createdAt.toLocaleDateString("en-GB")`)
- Confidence pill (e.g. `"87%"`) — only if not null
- Red "Parsing errors" badge if any issue has `severity === "error"`
- `<Link href={/recipeInput/drafts/${id}}>View</Link>`
- `<DraftListDiscardButton draftId={id} />` (client component, see below)

Empty state: centered message + `<Link href="/recipeInput">New recipe</Link>`.

---

### `src/app/(app)/recipeInput/drafts/DraftListDiscardButton.tsx` (new — client component)

Same fetch as `[id]/DiscardDraftButton.tsx` (DELETE `/api/drafts/${draftId}`) but calls `router.refresh()` on success instead of `router.push()`, so the user stays on the list and the deleted row disappears.

---

### `src/app/(app)/recipeInput/drafts/[id]/SaveForLaterButton.tsx` (new — client component)

A `<Link>` (not a button) to `/recipeInput/drafts`. No API call — the draft is already saved. Styled to match the existing action buttons (slate, neutral tone).

```typescript
"use client";
import Link from "next/link";

export default function SaveForLaterButton() {
  return (
    <Link
      href="/recipeInput/drafts"
      className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
    >
      Save for later
    </Link>
  );
}
```

---

## Files to modify

### `src/app/(app)/recipeInput/drafts/[id]/page.tsx`

1. Import and call `checkUserLoggedIn()` (auth gate — currently missing).
2. Add `include: { rawInput: { select: { createdById: true } } }` to `findUnique`.
3. Check ownership: `if (draftRecord.rawInput.createdById !== user.id) notFound()`.
4. Import `DraftIssue` and `DraftRecipe` from `@/lib/recipe/draftGenerator.types` — remove the local `DraftIssue` type definition (it duplicates the exported one). Keep `DraftJson` local for now since it's a looser cast type used for the JSON field read.
5. Add `<SaveForLaterButton />` to the action button row (between Retry and Publish).

Button order: **Re-parse with AI | Save for later | Publish | Discard**

### `src/app/(app)/userDashboard/Menu.tsx`

Add `href="/recipeInput/drafts"` to the "Your Recipes" card (currently has no href).

---

## Reuse

- `DraftIssue`, `DraftRecipe` from `src/lib/recipe/draftGenerator.types.ts` — already exported, use instead of redefining inline
- `DiscardDraftButton.tsx` fetch pattern — copy for `DraftListDiscardButton`, swap `router.push` → `router.refresh`
- Auth pattern: `checkUserLoggedIn()` from `@/lib/authCookie`
- Prisma ownership filter via relation: `where: { rawInput: { createdById: user.id } }`

---

## Verification

1. `make dev-run` — start the dev stack
2. Log in → go to `/userDashboard` → "Your Recipes" card should link to `/recipeInput/drafts`
3. Listing shows existing drafts with titles, dates, confidence, error badges
4. Click "View" → goes to draft detail
5. On draft detail, "Save for later" button navigates back to `/recipeInput/drafts`
6. On listing, "Discard" removes the row in place (no full navigation)
7. Log in as a different user → `/recipeInput/drafts/${id}` for another user's draft → 404
