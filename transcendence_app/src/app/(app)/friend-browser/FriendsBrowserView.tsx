"use client";

/**
 * Client view container for the friend-browser page.
 * It loads the three friend-browser lists and renders one table per list.
 */

import useFriendBrowser from "@/lib/friends/useFriendBrowser";
import FriendsTable from "./FriendsTable";

/**
 * Renders the three friend-browser sections:
 * - accepted friendships
 * - received friend requests
 * - sent friend requests
 */
export default function FriendsBrowserView({ userId }: { userId: string }) {
  const selectedFields: Array<"id" | "username" | "email"> = ["id", "username", "email"];

  const { friendships, friendRequestReceived, friendRequestSent } = useFriendBrowser(userId, {
    selectedFields,
  });

  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-gray-800">Manage your recipe-sharing network</h1>

      <FriendsTable
        title="Friends"
        users={friendships.friendships}
        loading={friendships.loading}
        error={friendships.error}
        emptyMessage="You do not have any friends yet."
      />

      <FriendsTable
        title="Incoming Friend Requests"
        users={friendRequestReceived.friendRequestsReceived}
        loading={friendRequestReceived.loading}
        error={friendRequestReceived.error}
        emptyMessage="You do not have any incoming friend requests."
      />

      <FriendsTable
        title="Outgoing Friend Requests"
        users={friendRequestSent.friendRequestsSent}
        loading={friendRequestSent.loading}
        error={friendRequestSent.error}
        emptyMessage="You have not sent any friend requests."
      />
    </div>
  );
}
