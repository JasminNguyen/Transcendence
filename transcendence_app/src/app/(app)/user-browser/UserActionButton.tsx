/**
 * FriendActionButton.tsx
 *
 * Client-side React component that renders a button for sending a friend request
 * from the current user to another user.
 *
 * This file contains:
 * - a helper function for calling the friends API
 * - a UI component that handles loading, success, and error states
 *
 * Why `"use client"` is needed:
 * In Next.js, this directive marks the file as a Client Component.
 * That is necessary here because the component uses `useState`, handles
 * button clicks in the browser, and performs a client-side `fetch` request.
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/reusable-components/Button";

/**
 * Sends a POST request to the `/api/friends` endpoint to add a friend.
 *
 * The function expects two user IDs:
 * - `idUser`: the user who is sending the friend request
 * - `idFriend`: the user who should be added as a friend
 *
 * If the server responds with an error, the function tries to read a more
 * specific error message from the JSON response body. If that fails, it falls
 * back to a default message.
 *
 * @param idUser ID of the current user who wants to add a friend
 * @param idFriend ID of the user to be added as a friend
 * @returns A promise that resolves when the friend was added successfully
 * @throws {Error} Throws an error with a user-friendly message if the request fails
 */
const handleCreateFriendRequest = async (idUser: string, idFriend: string) => {
  const response = await fetch("/api/friend-requests", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      idUser,
      idFriend,
    }),
  });

  if (!response.ok) {
    let errorMessage = "Could not send friend request";

    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        errorMessage = body.error;
      }
    } catch (parseError) {
      console.error("Failed to parse friend request error response as JSON", parseError);
    }

    throw new Error(errorMessage);
  }
};

type UserActionButtonProps = {
  userId: string;
  friendId: string;
};

/**
 * Renders a button that allows a user to add another user as a friend.
 *
 * The component manages three UI states:
 * - `isAdded`: whether the friend was added successfully
 * - `isSubmitting`: whether the request is currently in progress
 * - `error`: stores an error message if the request fails
 *
 * Behavior:
 * - Prevents duplicate requests while a request is already running
 * - Prevents sending the request again after success
 * - Shows a loading label during submission
 * - Shows an error message below the button if something goes wrong
 *
 * @param props Component props containing `userId` and `friendId`
 * @returns A button with optional error feedback
 */
export default function UserActionButton({ userId, friendId }: UserActionButtonProps) {
  const [isAdded, setIsAdded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Handles the button click for adding a friend.
   *
   * Early return:
   * If the friend has already been added or a request is already running,
   * the function stops immediately. This is a guard clause. A guard clause
   * is a short condition at the beginning of a function that prevents invalid
   * or unnecessary work.
   *
   * Workflow:
   * 1. Mark submission as active
   * 2. Clear any previous error
   * 3. Call the API helper
   * 4. Mark the friend as added on success
   * 5. Store an error message on failure
   * 6. Reset the submitting state in `finally`
   *
   * `finally` is important because it always runs, whether the request
   * succeeds or fails.
   *
   * @returns A promise that resolves when the click handling is finished
   */
  const onAddFriend = async () => {
    if (isAdded || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await handleCreateFriendRequest(userId, friendId);
      setIsAdded(true);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Could not send friend request");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        onClick={onAddFriend}
        disabled={isAdded || isSubmitting}
        variant={isAdded ? "success" : "surface"}
      >
        {isAdded ? "Friend Request Sent" : isSubmitting ? "Sending..." : "Send Friend Request"}
      </Button>
      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}

