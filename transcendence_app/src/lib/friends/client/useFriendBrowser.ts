"use client";

import useFriendRequestReceived from "./useFriendRequestReceived";
import useFriendRequestSent from "./useFriendRequestSent";
import useFriendship from "./useFriendship";
import type { User } from "@prisma/client";
import type { FriendWhereCondition } from "../types";

type UseFriendBrowserResult = {
  friendships: ReturnType<typeof useFriendship>;
  friendRequestSent: ReturnType<typeof useFriendRequestSent>;
  friendRequestReceived: ReturnType<typeof useFriendRequestReceived>;
};

/**
 * Options accepted by `useFriendBrowser` for field selection and filtering.
 *
 * K extends keyof User means that selected fields must be valid
 * property names from the User type.
 *
 */
type UseFriendBrowserOptions<K extends keyof User> = {
  selectedFields?: K[];
  friendWhere?: Partial<Record<keyof User, FriendWhereCondition>>;
  // scope?: "browse" | "all";
};

export default function useFriendBrowser<K extends keyof User>(
  userId: string,
  options?: UseFriendBrowserOptions<K>
): UseFriendBrowserResult {
  const friendships = useFriendship(userId, options);
  const friendRequestSent = useFriendRequestSent();
  const friendRequestReceived = useFriendRequestReceived();

  return { friendships, friendRequestSent, friendRequestReceived };
}
