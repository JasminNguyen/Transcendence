/**
 * Client-side function to remove a friend from the user's friend list.
 *
 */

/**
 * Shape of the error payload we may receive from the friendship API.
 * We use this to safely read `body.error` when the request fails.
 */
type FriendshipMutationErrorResponse = {
  error?: string;
};

/**
 * Handles a request to remove a friend from the user's friend list.
 *
 * This module sends a DELETE request to the friendship API with the IDs of both
 * users involved in the friendship. The server will handle the logic of removing
 * the friendship record from the database.
 * 
 * @param userId the user ID of the logged-in user who wants to remove a friend
 * @param friendId the user ID of the friend to be removed
 * @returns a promise that resolves when the friend was removed successfully
 * @throws {Error} throws an error with a user-friendly message when the request fails
 */
export default async function removeFriend(
    userId: string, 
    friendId: string
): Promise<void> {
const response = await fetch("/api/friendships", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userId: userId,
      friendId: friendId
    }),
  });

  if (!response.ok) {
    let errorMessage = "Could not remove friend";

    try {
      const body = await response.json() as FriendshipMutationErrorResponse;

      if (body.error) {
        errorMessage = body.error;
      }
    } catch {}

    throw new Error(errorMessage);
  }
}