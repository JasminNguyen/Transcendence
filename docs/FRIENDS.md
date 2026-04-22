# Friend Request Management Module

## Overview

The **Friend Request Management** module is a custom module of choice. It
documents the part of the friend system that handles the request lifecycle
before two users become accepted friends.

This documentation intentionally does not claim the already documented baseline
feature where users can add other users as friends and see their online status.
That part belongs to another feature module. The focus here is the extra
workflow around pending requests: sending, accepting, rejecting, canceling, and
managing requests from a dedicated friends page.

## Why We Chose This Module

The project is a recipe-sharing application, so user relationships matter. A
simple "add friend" button would be technically easier, but it would also make
connections one-sided and automatic. In a social application, both users should
have control over who becomes part of their network.

The friend request workflow solves this by making friendship a consent-based
process:

- One user sends a request.
- The receiving user can accept or reject it.
- The sending user can see that the request is still pending.
- The sending user can cancel the request if they change their mind.
- Accepted friendships are shown separately from pending requests.

This makes the social part of the app easier to understand and safer to use.
Users do not have to guess whether they are already connected to someone, who
is waiting for their response, or which invitations they have already sent.

## What Counts for This Module

This module covers:

- Pending incoming friend requests.
- Pending outgoing friend requests.
- Accepting a request.
- Rejecting or canceling a request.
- Removing an existing friendship.
- A friends page that groups the different states into separate tables.
- Backend validation and authorization for each state-changing action.
- Database consistency when a request becomes a friendship.

This module does not count:

- Basic user search.
- The basic ability to add another user as a friend.
- Displaying online status.

## User-Facing Workflow

The user sees the request workflow on the friends page. The page separates the
relationship data into three understandable sections:

- **Friends**: accepted friendships, with an action to remove a friend.
- **Incoming Friend Requests**: requests sent by other users, with actions to
  accept or reject.
- **Outgoing Friend Requests**: requests sent by the current user, with an
  action to cancel.

This separation is important because each state has different possible actions.
For example, an incoming request can be accepted, but an outgoing request cannot
be accepted by the sender. By splitting the UI into separate sections, the
available actions stay clear and the user is less likely to make mistakes.

## Data Model

The module uses two Prisma models:

- `FriendRequest`
- `Friendship`

`FriendRequest` represents only open requests. When a request is accepted,
rejected, or canceled, the open request row is removed. This keeps the table
simple: if a row exists, the request is still pending.

`Friendship` represents accepted friendships. The project stores each accepted
friendship as two mirrored rows:

```text
User A -> User B
User B -> User A
```

This mirrored structure makes it easy to load all friends for one user by
querying rows where the logged-in user is stored as `userIdA`. The tradeoff is
that creating or deleting a friendship must always update both directions.

Important constraints in the schema:

- `FriendRequest` has a unique pair of `requesterId` and `receiverId`.
- `Friendship` has a unique pair of `userIdA` and `userIdB`.
- Both models have indexes for efficient lookups by user ID.
- Relations use cascading deletion so user-related social data is cleaned up
  when a user is deleted.

## Backend Implementation

The backend is implemented with Next.js API routes and Prisma.

Main files:

- `transcendence_app/src/app/api/friend-requests/route.ts`
- `transcendence_app/src/app/api/friendships/route.ts`
- `transcendence_app/src/lib/friends/server/acceptFriendRequest.ts`
- `transcendence_app/src/lib/friends/server/getFriendships.ts`
- `transcendence_app/src/lib/friends/server/getReceivedFriendRequests.ts`
- `transcendence_app/src/lib/friends/server/getSentFriendRequests.ts`

### Creating a Friend Request

When a user sends a friend request, the API route:

1. Parses and validates the request body with Zod.
2. Checks that the user is authenticated.
3. Prevents sending a request to yourself.
4. Verifies that the target user exists.
5. Checks whether the users are already friends.
6. Checks whether the same pending request already exists.
7. Checks whether a reverse pending request exists.
8. Creates a new `FriendRequest` row if all checks pass.

The reverse request case is important. If User A sends a request to User B, and
User B later tries to send a request to User A, the system should not create two
opposing pending requests. Instead, it treats the second action as acceptance
and creates the friendship.

### Accepting a Friend Request

Accepting a friend request is more complex than only changing a status field.
The system has to convert a pending request into an accepted friendship.

The API route first checks:

1. The request body is valid.
2. The logged-in user is the receiver of the request.
3. The requester and receiver are not the same user.
4. An open friend request exists.

After these checks, the route calls the shared server helper
`acceptFriendRequest`.

That helper runs the database writes inside one Prisma transaction:

1. Create `Friendship` row from requester to receiver.
2. Create `Friendship` row from receiver to requester.
3. Delete the matching open `FriendRequest`.
4. Delete any reverse open `FriendRequest`.

Doing this in one transaction is important. Without it, the database could end
up in an inconsistent state. For example, one friendship row could be created
while the second row fails, or an accepted request could still remain visible as
pending. The transaction makes the operation all-or-nothing.

### Rejecting or Canceling a Friend Request

Rejecting and canceling use the same API behavior because both actions mean
that the open request should no longer exist.

The route:

1. Validates the request body.
2. Checks that the logged-in user is either the requester or receiver.
3. Prevents self-targeted payloads.
4. Deletes the matching request in either direction.
5. Returns success even if no row was found.

Returning success when no row was found makes the operation idempotent. In
practice, this means the user can click an action and the system can safely
handle the case where the request was already removed.

### Removing a Friendship

Removing a friend deletes both mirrored `Friendship` rows. The route checks
that the logged-in user is allowed to perform the action and prevents deleting a
self-friendship. Then it deletes both directions so neither user keeps a stale
friendship row.

## Server-Side Data Loading

The friends page loads its data on the server before rendering the client view.
This is useful because the data is authentication-sensitive and should be
prepared for the current logged-in user.

The page loads three datasets:

- Accepted friendships.
- Incoming friend requests.
- Outgoing friend requests.

Each dataset has its own loader. This keeps the code readable and makes each
query responsible for one clear task.

The loaders also map Prisma's nested relation results into flat UI rows. This
keeps the React table components simple. Instead of making the UI know about
Prisma relation names like `requester`, `receiver`, or `userB`, the UI receives
ready-to-render fields such as `requesterUsername`, `receiverCountry`, or
`friendId`.

## Frontend Implementation

Main files:

- `transcendence_app/src/app/(app)/friend-browser/page.tsx`
- `transcendence_app/src/app/(app)/friend-browser/FriendsBrowserView.tsx`
- `transcendence_app/src/app/(app)/friend-browser/actions/FriendActions.tsx`
- `transcendence_app/src/app/(app)/friend-browser/actions/IncomingRequestActions.tsx`
- `transcendence_app/src/app/(app)/friend-browser/actions/OutgoingRequestActions.tsx`

The friends page uses a server component to load the data and a client
component to render the interactive tables. This split is useful for students
to understand:

- The server component is responsible for authenticated data loading.
- The client component is responsible for browser interaction and button
  actions.

The UI has separate action components for each relationship state:

- `IncomingRequestActions` accepts or rejects incoming requests.
- `OutgoingRequestActions` cancels outgoing requests.
- `FriendActions` removes accepted friendships.

### Show Recipes from Friend Browser (Full Flow)

The **Friends** table also includes a **Show Recipes** action per friend row.
This lets the user jump directly from the friend list to a recipe list filtered
to one accepted friend.

Main files involved:

- `transcendence_app/src/app/(app)/friend-browser/actions/FriendActions.tsx`
- `transcendence_app/src/app/(app)/recipe-browser/internal/RecipeBrowserView.tsx`
- `transcendence_app/src/app/(app)/recipe-browser/RecipeDisplay.tsx`
- `transcendence_app/src/lib/recipes/client_side/useRecipes.ts`
- `transcendence_app/src/app/api/recipes/route.ts`
- `transcendence_app/src/lib/friends/server/areUsersFriends.ts`

End-to-end behavior:

1. In `FriendActions`, clicking **Show Recipes** builds URL search params with
  `friendId` and navigates to `/recipe-browser?friendId=<id>`.
2. `RecipeBrowserView` reads `friendId` from `useSearchParams()` and forwards
  it into `RecipeDisplay`.
3. `RecipeDisplay` passes `friendId` to `useRecipes`, which includes it in the
  API request query.
4. `GET /api/recipes` reads `friendId` and performs a friendship authorization
  check with `areUsersFriends(currentUserId, friendId)`.
5. If users are friends, the API applies `where.authorId = friendId`, so only
  recipes authored by that friend are returned.
6. If users are not friends, the API returns `403 Forbidden` and does not leak
  friend-scoped recipe data.

Why this is important:

- The action is not only a UI shortcut; it is an authorization-aware filter.
- The trust boundary is server-side in the API, not in client code.
- Even if someone manually edits the `friendId` query in the browser URL, the
  backend still enforces friendship before returning data.

This avoids mixing unrelated actions in one component and makes it easier to
reason about which user is allowed to do what.

The table layout is responsive. On wider screens, rows are shown in a normal
table layout for quick comparison. On smaller screens, the page switches to a
stacked layout so usernames, countries, timestamps, and action buttons stay
readable.

## Technical Challenges Addressed

The main technical challenge was that friendship is not a single boolean value.
There are several possible states between two users:

- No relationship exists.
- The current user sent a pending request.
- The current user received a pending request.
- The users are accepted friends.
- A previous request or friendship was removed.

Each state needs different database queries, permissions, and UI actions.

The module also had to handle consistency. Accepting a request changes multiple
pieces of data at once. The implementation solves this with a Prisma
transaction so the database cannot end up half-updated.

Another challenge was authorization. A user should not be able to accept a
request that was not sent to them, cancel someone else's request, or remove a
friendship for another logged-in user. The API routes check the authenticated
user before changing data.

Finally, the page had to present all of this clearly. A single mixed list would
make the workflow confusing, so the UI separates accepted friends, incoming
requests, and outgoing requests.

## Value Added to the Project

This module makes the social layer feel complete. Users can manage their recipe
sharing network instead of only creating one-way connections.

It adds value because it:

- Gives users control over who becomes their friend.
- Makes pending social actions visible.
- Prevents duplicate or contradictory requests.
- Keeps accepted friendships separate from pending invitations.
- Makes the database state reliable through transactions and constraints.
- Gives the project a realistic social workflow that can support future recipe
  sharing features.

For a recipe app, this matters because social trust can influence sharing. A
user may want to share recipes, preferences, or activity with selected people,
not with every account in the system.

## Why This Deserves Major Status

This module deserves **Major** status because it is a cross-cutting feature,
not just a small UI addition.

It includes:

- Prisma schema design for requests and accepted friendships.
- Database constraints and indexes.
- Authenticated API routes.
- Runtime input validation with Zod.
- Authorization checks for requester and receiver roles.
- Transactional database writes.
- Server-side data loading.
- Client-side action components.
- Responsive management UI.
- Error handling for each dataset and mutation path.

A Minor module would usually be narrower, such as adding one isolated button,
one page, or one simple database query. This module connects the database,
backend rules, server rendering, and frontend interaction into one complete
workflow. That amount of integration is why it is reasonable to claim it as a
Major module of choice.

## Team Member

Implemented by: **Markus S. (`mstracke`)**
