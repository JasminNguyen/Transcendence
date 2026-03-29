"use client";

/**
 * OutgoingRequestActions.tsx
 *
 * Client-side React component that renders the action button used in the
 * "Outgoing Friend Requests" table of the friend-browser page.
 *
 * This file contains:
 * - a fallback placeholder for the future reject-request client helper
 * - a UI component that handles loading, success, and error states
 *
 * Why `"use client"` is needed:
 * In Next.js, this directive marks the file as a Client Component.
 * That is necessary here because the component uses `useState` and handles
 * button clicks in the browser.
 */

import { useState } from "react";
import { Button } from "@/components/reusable-components/Button";

/**
 * Function signature expected from the future reject request helper.
 */
type RejectFriendRequestAction = (userId: string, otherUserId: string) => Promise<void>;

/**
 * Placeholder implementation used until the real reject helper is connected.
 *
 * Replace this by importing your real helper from:
 * `@/lib/friends/api/rejectFriendRequest`
 */
const notIntegratedRejectRequest: RejectFriendRequestAction = async () => {
  throw new Error(
    "Reject friend request is not wired yet. Import your helper from '@/lib/friends/api/rejectFriendRequest' and pass it as rejectFriendRequestAction."
  );
};

/**
 * Props accepted by the `OutgoingRequestActions` component.
 */
type OutgoingRequestActionsProps = {
  userId: string;
  receiverId: string;
  rejectFriendRequestAction?: RejectFriendRequestAction;
  onActionComplete?: () => void | Promise<void>;
};

/**
 * Renders the action area for one row in the "Outgoing Friend Requests" table.
 *
 * Available action:
 * - reject or cancel a previously sent friend request
 *
 * @param props Component props containing ids and optional callbacks.
 * @returns A button with optional error feedback.
 */
export default function OutgoingRequestActions({
  userId,
  receiverId,
  rejectFriendRequestAction = notIntegratedRejectRequest,
  onActionComplete,
}: OutgoingRequestActionsProps) {
  const [isRejected, setIsRejected] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onRejectRequest = async () => {
    if (isRejected || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await rejectFriendRequestAction(userId, receiverId);
      setIsRejected(true);

      if (onActionComplete) {
        await onActionComplete();
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Could not reject friend request");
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
        {isRejected ? "Request Rejected" : isSubmitting ? "Rejecting..." : "Reject Request"}
      </Button>

      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}
