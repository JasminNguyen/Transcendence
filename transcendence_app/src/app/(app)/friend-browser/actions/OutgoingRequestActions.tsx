"use client";

/**
 * Client-side React component for handling actions on outgoing friend requests.
 *
 * This file contains:
 * - the integrated decline/cancel friend request helper
 * - a UI component that handles loading, success, and error states for the action
 *
 * Why `"use client"` is needed:
 * In Next.js, this directive marks the file as a Client Component.
 * That is necessary here because the component uses `useState` and handles
 * button clicks in the browser.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/reusable-components/Button";
import declineFriendRequest from "@/lib/friends/api/declineFriendRequest";

/**
 * Function signature for the decline/cancel friend request helper.
 */
type DeclineFriendRequestAction = (userId: string, otherUserId: string) => Promise<void>;

/**
 * Props accepted by the `OutgoingRequestActions` component.
 *
 * @property userId - The ID of the logged-in user (the sender of the request)
 * @property receiverId - The ID of the user who received the friend request
 * @property declineFriendRequestAction - Optional override for the decline/cancel action
 * @property onActionComplete - Optional callback after action completes
 */
type OutgoingRequestActionsProps = {
  userId: string;
  receiverId: string;
  declineFriendRequestAction?: DeclineFriendRequestAction;
  onActionComplete?: () => void | Promise<void>;
};

/**
 * Renders the action area for one row in the "Outgoing Friend Requests" table.
 *
 * Available action:
 * - Decline or cancel a previously sent friend request
 *
 * Handles loading, success, and error states for the action.
 *
 * @param props Component props containing user IDs and optional callbacks.
 * @returns A button with optional error feedback.
 */
export default function OutgoingRequestActions({
  userId,
  receiverId,
  declineFriendRequestAction = declineFriendRequest,
  onActionComplete,
}: OutgoingRequestActionsProps) {
  const router = useRouter();
  const [isRejected, setIsRejected] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onRejectRequest = async () => {
    if (isRejected || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await declineFriendRequestAction(userId, receiverId);
      setIsRejected(true);

      if (onActionComplete) {
        await onActionComplete();
      }
      router.refresh();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Could not cancel the friend request");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        onClick={onRejectRequest}
        disabled={isRejected || isSubmitting}
        variant={isRejected ? "success" : "surface"}
        size="sm"
      >
        {isRejected ? "Request Canceled" : isSubmitting ? "Canceling..." : "Cancel Request"}
      </Button>

      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}
