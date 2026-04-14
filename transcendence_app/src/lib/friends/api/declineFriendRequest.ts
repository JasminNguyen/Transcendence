/**
 * Client-side function to decline or cancel a friend request.
 *
 */

/**
 * Shape of the error payload we may receive from the friendship API.
 * We use this to safely read `body.error` when the request fails.
 */
type FriendRequestMutationErrorResponse = {
    error?: string;
};

/**
 * Handles a request to decline (or cancel) a friend request.
 *
 * This function sends a DELETE request to the friend-requests API with the IDs of both
 * users involved in the friend request. The server will handle the logic of removing
 * the friend request record from the database.
 *
 * @param requesterId the user ID of the person who sent the friend request
 * @param receiverId the user ID of the person who received the friend request
 * @returns a promise that resolves when the request was declined or canceled successfully
 * @throws {Error} throws an error with a user-friendly message when the request fails
 */
export default async function declineFriendRequest(
    requesterId: string,
    receiverId: string,
): Promise<void> {
    const response = await fetch("/api/friend-requests", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ requesterId, receiverId }),
    });

    if (!response.ok) {
        let errorMessage = "Could not decline friend request";

        try {
            const body = (await response.json()) as FriendRequestMutationErrorResponse;

            if (body.error) {
                errorMessage = body.error;
            }
        } catch {
            throw new Error("Failed to decline friend request");
        }

        throw new Error(errorMessage);
    }
}