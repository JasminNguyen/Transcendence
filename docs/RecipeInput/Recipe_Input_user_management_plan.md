# Recipe Input — User Management & Schema Plan

## Goal

Lock down the recipe input and draft pipeline so that only the user who created a draft can view, edit, retry, and publish it. Correctly link published recipes to their author via a real FK relation. Replace the `desc` text-dump placeholder with a proper `RecipeStep` table so published steps are stored and displayable.

---

## Current State

| Location | Problem |
|---|---|
| `recipeInput/page.tsx` | No auth check — unauthenticated users can access the input form |
| `recipeInput/drafts/[id]/page.tsx` | No auth check, no ownership check |
| `POST /api/drafts` | Accepts `createdById` from the request body — caller can spoof any userId |
| `GET /api/drafts` (route.ts) | No auth, no ownership check |
| `PATCH /api/drafts` (route.ts) | No auth, no ownership check |
| `POST /api/drafts/[id]/retry` | No auth, no ownership check |
| `POST /api/recipes` | No auth, no ownership check |
| `Recipe.author` | Plain `String?` — not linked to User table, comment in schema says "Will be logged in user at some point" |
| `Recipe.desc` | Steps stored as a single string — never populated by AI pipeline; null for all AI-published recipes |
| `POST /api/recipes` | Publish handler ignores `draft.steps[]` entirely — steps are lost on publish |
| `RecipeSteps` component | Renders `recipe.desc` as plain text; shows nothing for AI-published recipes |

### Ownership chain (existing schema)

```
RecipeDraft → rawInput.createdById → User.id
```

`RecipeDraft` itself has no owner field. Ownership is traced through `RawInput.createdById`.

---

## Schema Changes

All three schema changes go into a single migration.

### Recipe.desc — Drop

`Recipe.desc String?` was a placeholder for steps-as-text. It was never populated by the AI publish pipeline — every AI-published recipe has `desc = null`. Drop it. Steps move to `RecipeStep`.

`Recipe.descShort String?` is a separate concern (card blurb/teaser). It is actively used in the recipe browser and landing page. Keep it; leave null for AI-published recipes for now.

**Migration note**: `desc` is nullable and never populated by the current pipeline. Safe to drop.

---

### RecipeStep table — Add

```prisma
model RecipeStep {
  id       Int    @id @default(autoincrement())
  recipeId Int
  recipe   Recipe @relation(fields: [recipeId], references: [id], onDelete: Cascade)
  position Int    // 0-indexed insertion order
  text     String @db.Text

  @@index([recipeId, position])
}
```

Add the back-relation on `Recipe`:

```prisma
model Recipe {
  // ...
  steps RecipeStep[]
}
```

Follows the same pattern as `RecipeIngredient`. Enables per-step rendering, future editing, and reordering.

---

### Recipe.authorId

### Problem

`Recipe` has `author String?` (free text). There is no FK to `User`, so:
- We cannot enforce that only the creator can do things with the recipe
- We cannot reliably display the author's current username/name
- The field is a placeholder (the schema comment confirms this)

### Solution

Replace the `author String?` placeholder with a proper FK relation:

```prisma
model Recipe {
  // ... existing fields ...

  // Remove: author String?
  authorId   String?
  authorUser User?   @relation(fields: [authorId], references: [id], onDelete: SetNull)
}

model User {
  // ... existing fields ...
  recipes Recipe[]
}
```

**Why `onDelete: SetNull`**: if a user is deleted, their published recipes remain visible but show no author — cleaner than cascading deletes on public content.

**Migration note**: existing `Recipe` rows have `author = null` (the field was never populated), so the migration is safe — drop the column, add `authorId` column defaulting to null.

### Displaying the author

After this change, queries that need to show the author name include the relation:

```typescript
prisma.recipe.findUnique({
  where: { id },
  include: { authorUser: { select: { name: true, username: true } } },
})
```

Display: prefer `authorUser.username`, fall back to `authorUser.name`, fall back to "Unknown".

---

## Implementation Steps

### Step 1 — Schema migration (one migration, all changes)

In `schema.prisma`:
- Remove `author String?` from `Recipe`
- Remove `desc String?` from `Recipe`
- Add `authorId String?` and `authorUser User? @relation(..., onDelete: SetNull)` to `Recipe`
- Add `steps RecipeStep[]` back-relation to `Recipe`
- Add `recipes Recipe[]` to `User`
- Add `RecipeStep` model (see above)

Run:
```
prisma migrate dev --name recipe_author_fk_and_steps_table
```

---

### Step 2 — `POST /api/drafts` — auth + fix createdById

**File**: `src/app/api/drafts/route.ts`

- Call `getAuthenticatedUser()` at the top
- Return `401` if no session
- Remove `createdById` from body parsing entirely — use `user.id` from session
- Remove the body validation for `createdById`

```typescript
const user = await getAuthenticatedUser();
if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// use user.id as createdById
```

---

### Step 3 — `GET /api/drafts` and `PATCH /api/drafts` — auth + ownership

**File**: `src/app/api/drafts/route.ts`

For both handlers:
1. Call `getAuthenticatedUser()` → 401 if null
2. Load the draft including `rawInput`
3. Check `draft.rawInput.createdById === user.id` → 403 if mismatch

```typescript
const user = await getAuthenticatedUser();
if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

const draft = await prisma.recipeDraft.findUnique({ where: { id }, include: { rawInput: true } });
if (!draft) return NextResponse.json({ error: "Not found" }, { status: 404 });
if (draft.rawInput.createdById !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
```

---

### Step 4 — `POST /api/drafts/[id]/retry` — auth + ownership

**File**: `src/app/api/drafts/[id]/retry/route.ts`

Same pattern as Step 3.

---

### Step 5 — `POST /api/recipes` — auth + ownership + set authorId + save steps

**File**: `src/app/api/recipes/route.ts`

1. Call `getAuthenticatedUser()` → 401 if null
2. Load draft including `rawInput`
3. Check ownership → 403 if mismatch
4. Pass `authorId: user.id` when creating the Recipe
5. After creating ingredient rows, bulk-create `RecipeStep` rows from `draft.steps[]`

```typescript
const user = await getAuthenticatedUser();
if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// after loading draftRecord:
if (draftRecord.rawInput.createdById !== user.id)
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });

// in prisma.recipe.create:
data: {
  name: ...,
  authorId: user.id,
  ...
}

// after ingredient loop:
const validSteps = draft.steps.filter((s) => s.text?.trim());
if (validSteps.length > 0) {
  await prisma.recipeStep.createMany({
    data: validSteps.map((s, i) => ({
      recipeId: recipe.id,
      position: i,
      text: s.text.trim(),
    })),
  });
}
```

---

### Step 6 — `recipeInput/page.tsx` — auth gate

**File**: `src/app/(app)/recipeInput/page.tsx`

Add `checkUserLoggedIn()` — redirects to `/login` if unauthenticated.

```typescript
import checkUserLoggedIn from "@/lib/authCookie";

export default async function RecipeInputPage() {
  await checkUserLoggedIn();
  return <WrappedInputForm />;
}
```

---

### Step 7 — `recipeInput/drafts/[id]/page.tsx` — auth + ownership

**File**: `src/app/(app)/recipeInput/drafts/[id]/page.tsx`

1. Call `checkUserLoggedIn()` → get the user
2. After loading `draftRecord`, check `draftRecord.rawInput.createdById === user.id`
3. If mismatch → `notFound()` (don't leak that the draft exists)

```typescript
const user = await checkUserLoggedIn();
// ...
if (draftRecord.rawInput.createdById !== user.id) {
  notFound();
}
```

---

### Step 8 — `recipe/[id]/loader.ts` + `types.ts` — include steps, remove desc

**Files**:
- `src/app/(app)/recipe/[id]/loader.ts`
- `src/app/(app)/recipe/[id]/types.ts`

In `loader.ts`, replace `"desc"` in the fields array with a direct Prisma include:

```typescript
// Remove "desc" from fields list.
// Add include for steps:
const recipe = await prisma.recipe.findUnique({
  where: { id: recipeId },
  select: { id: true, name: true, descShort: true, imageCount: true, authorId: true },
  // or however getRecipesWithCondition works — may need to add steps as a separate include
});
const steps = await prisma.recipeStep.findMany({
  where: { recipeId },
  orderBy: { position: "asc" },
  select: { position: true, text: true },
});
```

In `types.ts`:
- Remove `desc: string | null`
- Replace `author: string | null` with `authorId: string | null` (authorUser relation added later when needed for display)
- Add `steps: Array<{ position: number; text: string }>`

---

### Step 9 — `RecipeSteps` component — render from steps array

**File**: `src/app/(app)/recipe/[id]/components.tsx`

The current `RecipeSteps` component passes `recipe.desc` as plain text to a `Card`. Replace with an ordered list rendered from the steps array:

```tsx
export function RecipeSteps({ steps }: { steps: Array<{ position: number; text: string }> }) {
  return (
    <Card design={{ color: "bg-white", title: "Steps" }} className="mt-6 shadow" disableHover>
      {steps.length === 0 ? (
        <p className="text-sm text-slate-500">No steps.</p>
      ) : (
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
          {steps.map((s) => (
            <li key={s.position}>{s.text}</li>
          ))}
        </ol>
      )}
    </Card>
  );
}
```

Update `page.tsx` call site: `<RecipeSteps steps={steps} />` (steps comes from loader, not recipe object).

Also update:
- `api/recipes/control.ts` — remove `"desc"` from the valid fields list
- `RecipeDisplay.tsx` and `RecipeBrowserView.tsx` — `descShort` stays, no change needed

---

## Out of Scope

- `GET /api/recipes` — intentionally public (recipe browsing)
- `GET /api/recipes/[id]` — published recipes are public
- User registration (`POST /api/users`) — no auth required by design

---

## Checklist

- [ ] Step 1 — Schema: add `RecipeStep` table, add `authorId` FK, remove `author String?` and `desc String?`, run migration
- [ ] Step 2 — `POST /api/drafts`: auth + derive createdById from session
- [ ] Step 3 — `GET` + `PATCH /api/drafts`: auth + ownership check
- [ ] Step 4 — `POST /api/drafts/[id]/retry`: auth + ownership check
- [ ] Step 5 — `POST /api/recipes`: auth + ownership check + set authorId + save steps to RecipeStep
- [ ] Step 6 — `recipeInput/page.tsx`: auth gate
- [ ] Step 7 — `recipeInput/drafts/[id]/page.tsx`: auth + ownership check
- [ ] Step 8 — `recipe/[id]/loader.ts` + `types.ts`: load steps from RecipeStep, remove desc
- [ ] Step 9 — `RecipeSteps` component: render steps array; update `control.ts` (remove desc field)
