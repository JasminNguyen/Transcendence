"use client";

/**
 * IncomingRequestActions.tsx
 *
 * Client-side React component that renders the action buttons used in the
 * "Incoming Friend Requests" table of the friend-browser page.
 *
 * This file contains:
 * - fallback placeholders for the future request-mutation client helpers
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
 * Function signature expected from the future accept/reject request helpers.
 */
type FriendRequestAction = (userId: string, otherUserId: string) => Promise<void>;

/**
 * Placeholder implementation used until the real accept helper is connected.
 *
 * Replace this by importing your real helper from:
 * `@/lib/friends/api/acceptFriendRequest`
 */
const notIntegratedAcceptRequest: FriendRequestAction = async () => {
  throw new Error(
    "Accept friend request is not wired yet. Import your helper from '@/lib/friends/api/acceptFriendRequest' and pass it as acceptFriendRequestAction."
  );
};

/**
 * Placeholder implementation used until the real reject helper is connected.
 *
 * Replace this by importing your real helper from:
 * `@/lib/friends/api/rejectFriendRequest`
 */
const notIntegratedRejectRequest: FriendRequestAction = async () => {
  throw new Error(
    "Reject friend request is not wired yet. Import your helper from '@/lib/friends/api/rejectFriendRequest' and pass it as rejectFriendRequestAction."
  );
};

/**
 * Props accepted by the `IncomingRequestActions` component.
 */
type IncomingRequestActionsProps = {
  userId: string;
  requesterId: string;
  acceptFriendRequestAction?: FriendRequestAction;
  rejectFriendRequestAction?: FriendRequestAction;
  onActionComplete?: () => void | Promise<void>;
};

/**
 * Renders the action area for one row in the "Incoming Friend Requests" table.
 *
 * Available actions:
 * - accept the received request
 * - reject the received request
 *
 * @param props Component props containing ids and optional callbacks.
 * @returns A button group with optional error feedback.
 */
export default function IncomingRequestActions({
  userId,
  requesterId,
  acceptFriendRequestAction = notIntegratedAcceptRequest,
  rejectFriendRequestAction = notIntegratedRejectRequest,
  onActionComplete,
}: IncomingRequestActionsProps) {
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
        await rejectFriendRequestAction(userId, requesterId);
      }

      setResolvedAction(action);

      if (onActionComplete) {
        await onActionComplete();
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else if (action === "accept") {
        setError("Could not accept friend request");
      } else {
        setError("Could not reject friend request");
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
