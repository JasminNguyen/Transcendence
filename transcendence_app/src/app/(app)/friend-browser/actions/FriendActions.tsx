"use client";

/**
 * FriendRowActions.tsx
 *
 * Client-side React component that renders the action buttons used in the
 * "Friends" table of the friend-browser page.
 *
 * This file contains:
 * - the integrated removeFriend client helper as the default action for removing a friend
 * - a UI component that handles loading, success, and error states
 * - an optional navigation button for opening the friend's recipes page
 *
 * Why `"use client"` is needed:
 * In Next.js, this directive marks the file as a Client Component.
 * That is necessary here because the component uses `useState` and handles
 * button clicks in the browser.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/reusable-components/Button";
import removeFriend from "@/lib/friends/api/removeFriend";

/**
 * Function signature expected from the remove-friend API helper.
 */
type RemoveFriendAction = (userId: string, friendId: string) => Promise<void>;

/**
 * Props accepted by the `FriendActions` component.
 */
type FriendActionsProps = {
  userId: string;
  friendId: string;
  recipesHref?: string;
  removeFriendAction?: RemoveFriendAction;
  onActionComplete?: () => void | Promise<void>;
};

/**
 * Renders the action area for one row in the "Friends" table.
 *
 * Available actions:
 * - remove the selected friend
 * - navigate to the friend's recipes page when a `recipesHref` is provided
 *
 * @param props Component props containing ids, optional recipes link, and optional callbacks.
 * @returns A button group with optional error feedback.
 */
export default function FriendActions({
  userId,
  friendId,
  recipesHref,
  removeFriendAction = removeFriend,
  onActionComplete,
}: FriendActionsProps) {
  const router = useRouter();
  const [isRemoved, setIsRemoved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onRemoveFriend = async () => {
    if (isRemoved || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await removeFriendAction(userId, friendId);
      setIsRemoved(true);
      router.refresh();

      if (onActionComplete) {
        await onActionComplete();
      }
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Could not remove friend");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {recipesHref ? (
          <ButtonLink href={recipesHref} variant="accent" size="sm">
            Show Recipes
          </ButtonLink>
        ) : (
          <Button type="button" variant="accent" size="sm" disabled>
            Show Recipes
          </Button>
        )}

        <Button
          type="button"
          onClick={onRemoveFriend}
          disabled={isRemoved || isSubmitting}
          variant={isRemoved ? "success" : "surface"}
          size="sm"
        >
          {isRemoved ? "Friend Removed" : isSubmitting ? "Removing..." : "Remove Friend"}
        </Button>
      </div>

      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}
