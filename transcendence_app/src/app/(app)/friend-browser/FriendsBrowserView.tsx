"use client";

/**
 * Client view container for the friend-browser page.
 * It loads the three friend-browser lists and renders one table per list.
 */

import useFriendBrowser from "@/lib/friends/useFriendBrowser";
import FlexibleTable from "@/components/reusable-components/FlexibleTable";
import FriendActionButton from "./FriendActionButton";

/**
 * Renders the three friend-browser sections:
 * - accepted friendships
 * - received friend requests
 * - sent friend requests
 */
export default function FriendsBrowserView({ userId }: { userId: string }) {
  const selectedFields: Array<"id" | "username" | "email"> = ["id", "username", "email"];

  const { friendships, friendRequestSent, friendRequestReceived} = useFriendBrowser(userId, {
    selectedFields,
  });

  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-gray-800">Manage your recipe-sharing network</h1>

      <FlexibleTable
        title="Friends"
        columns={[
          { id: "username", header: "Username", renderCell: (friend) => friend.username ?? "N/A" },
          { id: "email", header: "Email", renderCell: (friend) => friend.email ?? "N/A" },
          { id: "actions", header: "Actions", renderCell: (friend) => <button className="text-blue-600">View Profile</button> },
        ]}
        rows={friendships.friendships}
        rowKey={(friend) => friend.id ?? Math.random()}
        loading={friendships.loading}
        error={friendships.error ? "Could not load friends." : undefined}
        emptyState="You do not have any friends yet."
      />

      <FlexibleTable
        title="Incoming Friend Requests"
        columns={[
          { id: "username", header: "Username", renderCell: (friendRequestReceived) => friendRequestReceived.username ?? "N/A" },
          { id: "email", header: "Email", renderCell: (friendRequestReceived) => friendRequestReceived.email ?? "N/A" },
          { id: "created_at", header: "Requested at", renderCell: (friendRequestReceived) => friendRequestReceived.createdAt ?? "N/A" },
          { id: "actions", header: "Actions", renderCell: (friendRequestReceived) => <button className="text-green-600">Accept</button> },
        ]}
        rows={friendRequestReceived.friendRequestsReceived}
        rowKey={(friendRequestReceived) => friendRequestReceived.id ?? Math.random()}
        loading={friendRequestReceived.loading}
        error={friendRequestReceived.error ? "Could not load incoming friend requests." : undefined}
        emptyState="You do not have any incoming friend requests."
      />

      <FlexibleTable
        title="Outgoing Friend Requests"
        columns={[
          { id: "username", header: "Username", renderCell: (friendRequestSent) => friendRequestSent.receiverUsername ?? "N/A" },
          { id: "email", header: "Email", renderCell: (friendRequestSent) => friendRequestSent.receiverEmail ?? "N/A" },
          { id: "actions", header: "Actions", renderCell: (friendRequestSent) => (
            <FriendActionButton userId={userId} friendId={friendRequestSent.receiverId} />
          ) },
        ]}
        rows={friendRequestSent.friendRequestsSent}
        rowKey={(friendRequestSent) => friendRequestSent.requestId}
        loading={friendRequestSent.loading}
        error={friendRequestSent.error ? "Could not load outgoing friend requests." : undefined}
        emptyState="You have not sent any friend requests."
      />
    </div>
  );
}
