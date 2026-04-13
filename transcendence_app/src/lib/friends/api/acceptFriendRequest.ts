/**
 * Client-side API helper for accepting incoming friend requests.
 *
 * This module sends the accepted request to the friendship API so the server
 * can create the friendship records and remove the now-resolved request.
 */

/**
 * Shape of the error payload we may receive from the friendship API.
 * We use this to safely read `body.error` when the request fails.
 */

type FriendshipMutationErrorResponse = {
  error?: string;
};

/**
 * Accepts an incoming friend request for the current logged-in user.
 *
 * In this flow, `requesterId` is the user who originally sent the request and
 * `userId` is the logged-in user who is accepting it.
 *
 * @param userId ID of the logged-in user who accepts the request.
 * @param requesterId ID of the user who originally sent the friend request.
 * @returns A promise that resolves when the friendship was created successfully.
 * @throws {Error} Throws a user-friendly error when the request fails.
 */
export default async function acceptFriendRequest(
  userId: string,
  requesterId: string
): Promise<void> {
  const response = await fetch("/api/friendships", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requesterId,
      receiverId: userId,
    }),
  });

  if (!response.ok) {
    let errorMessage = "Could not accept friend request";

    try {
      const body = (await response.json()) as FriendshipMutationErrorResponse;

      if (body.error) {
        errorMessage = body.error;
      }
    } catch {}

    throw new Error(errorMessage);
  }
}
