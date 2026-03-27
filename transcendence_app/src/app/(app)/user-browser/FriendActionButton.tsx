"use client";

import { useState } from "react";
import { Button } from "@/components/reusable-components/Button";

const handleAddFriend = async (idUser: string, idFriend: string) => {
  const response = await fetch("/api/friends", {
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
    let errorMessage = "Could not add friend";

    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        errorMessage = body.error;
      }
    } catch (parseError) {
      console.error("Failed to parse friendadd error response as JSON", parseError);
    }

    throw new Error(errorMessage);
  }
};

export default function FriendActionButton({ userId, friendId }: { userId: string; friendId: string }) {
  const [isAdded, setIsAdded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onAddFriend = async () => {
    if (isAdded || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await handleAddFriend(userId, friendId);
      setIsAdded(true);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Could not add friend");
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
        {isAdded ? "Friend Added" : isSubmitting ? "Adding..." : "Add Friend"}
      </Button>
      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}

