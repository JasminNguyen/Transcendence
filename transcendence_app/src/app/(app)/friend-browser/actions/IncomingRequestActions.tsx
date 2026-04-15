"use client";

/**
 * Client-side React component for handling actions on incoming friend requests.
 *
 * This file contains:
 * - the integrated accept and decline friend request helpers
 * - a UI component that handles loading, success, and error states for both actions
 *
 * Why `"use client"` is needed:
 * In Next.js, this directive marks the file as a Client Component.
 * That is necessary here because the component uses `useState` and handles
 * button clicks in the browser.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import acceptFriendRequest from "@/lib/friends/api/acceptFriendRequest";
import declineFriendRequest from "@/lib/friends/api/declineFriendRequest";
import { Button } from "@/components/reusable-components/Button";

/**
 * Function signature for accept/decline friend request helpers.
 */
type FriendRequestAction = (userId: string, otherUserId: string) => Promise<void>;

/**
 * Props accepted by the `IncomingRequestActions` component.
 *
 * @property userId - The ID of the logged-in user (the receiver of the request)
 * @property requesterId - The ID of the user who sent the friend request
 * @property acceptFriendRequestAction - Optional override for the accept action
 * @property declineFriendRequestAction - Optional override for the decline action
 * @property onActionComplete - Optional callback after action completes
 */
type IncomingRequestActionsProps = {
  userId: string;
  requesterId: string;
  acceptFriendRequestAction?: FriendRequestAction;
  declineFriendRequestAction?: FriendRequestAction;
  onActionComplete?: () => void | Promise<void>;
};

/**
 * Renders the action area for one row in the "Incoming Friend Requests" table.
 *
 * Available actions:
 * - Accept the received friend request
 * - Decline the received friend request
 *
 * Handles loading, success, and error states for both actions.
 *
 * @param props Component props containing user IDs and optional callbacks.
 * @returns A button group with optional error feedback.
 */
export default function IncomingRequestActions({
  userId,
  requesterId,
  acceptFriendRequestAction = acceptFriendRequest,
  declineFriendRequestAction = declineFriendRequest,
  onActionComplete,
}: IncomingRequestActionsProps) {
  const router = useRouter();
  const [resolvedAction, setResolvedAction] = useState<"accept" | "reject" | null>(null);
  const [activeAction, setActiveAction] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (action: "accept" | "reject") => {
    if (resolvedAction || activeAction) return;

    setActiveAction(action);
    setError(null);

    try {
      if (action === "accept") {
        await acceptFriendRequestAction(userId, requesterId);
      } else {
        await declineFriendRequestAction(requesterId, userId);
      }

      setResolvedAction(action);
      router.refresh();

      if (onActionComplete) {
        await onActionComplete();
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else if (action === "accept") {
        setError("Could not accept friend request");
      } else {
        setError("Could not decline friend request");
      }
    } finally {
      setActiveAction(null);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={() => void handleAction("accept")}
          disabled={resolvedAction !== null || activeAction !== null}
          variant={resolvedAction === "accept" ? "success" : "primary"}
          size="sm"
        >
          {resolvedAction === "accept"
            ? "Request Accepted"
            : activeAction === "accept"
              ? "Accepting..."
              : "Accept"}
        </Button>

        <Button
          type="button"
          onClick={() => void handleAction("reject")}
          disabled={resolvedAction !== null || activeAction !== null}
          variant={resolvedAction === "reject" ? "success" : "surface"}
          size="sm"
        >
          {resolvedAction === "reject"
            ? "Request Rejected"
            : activeAction === "reject"
              ? "Rejecting..."
              : "Reject"}
        </Button>
      </div>

      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}
