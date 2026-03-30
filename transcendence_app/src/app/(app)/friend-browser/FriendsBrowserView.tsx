"use client";

/**
 * Client view container for the friend-browser page.
 * It loads the three friend-browser lists and renders one table per list.
 */

import useFriendBrowser from "@/lib/friends/client/useFriendBrowser";
import FlexibleTable from "@/components/reusable-components/FlexibleTable";
import FriendActions from "./actions/FriendActions";
import IncomingRequestActions from "./actions/IncomingRequestActions";
import OutgoingRequestActions from "./actions/OutgoingRequestActions";
import type { ReceivedFriendRequestRow, ReceivedFriendRequestsData } from "@/lib/friends/types";
import type { SentFriendRequestRow, SentFriendRequestsData } from "@/lib/friends/types";
import type { FriendshipRow, FriendshipsData } from "@/lib/friends/types";

type FriendsBrowserViewProps = {
  userId: string;
  receivedFriendRequests: ReceivedFriendRequestsData;
  receivedFriendRequestsError: string | null;
  sentFriendRequests: SentFriendRequestsData;
  sentFriendRequestsError: string | null;
  Friendships: FriendshipsData;
  FriendshipsError: string | null;
};

/**
 * Renders the three friend-browser sections:
 * - accepted friendships
 * - received friend requests
 * - sent friend requests
 */
export default function FriendsBrowserView({ 
  userId, 
  receivedFriendRequests, 
  receivedFriendRequestsError,
  sentFriendRequests,
  sentFriendRequestsError,
  Friendships,
  FriendshipsError
}: FriendsBrowserViewProps) {
  const selectedFields: Array<"id" | "username" | "email"> = ["id", "username", "email"];

  const { friendships } = useFriendBrowser(userId, {
    selectedFields,
  });

  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-gray-800">Manage your recipe-sharing network</h1>

      <FlexibleTable
        title="Friends"
        columns={[
          { id: "username", header: "Username", renderCell: (friendships) => friendships.username ?? "N/A" },
          { id: "email", header: "Email", renderCell: (friendships) => friendships.email ?? "N/A" },
          { id: "status", header: "Online-Status", renderCell: (friendships) => <span className="text-gray-400">Coming soon</span> },
          {
            id: "actions",
            header: "Actions",
            renderCell: (friend) => (
              <FriendActions
                userId={userId}
                friendId={friend.id ?? ""}
                recipesHref={friend.id ? `/recipes?userId=${friend.id}` : undefined}
              />
            ),
          },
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
          { id: "username", header: "Username", renderCell: (receivedFriendRequests) => receivedFriendRequests.requesterUsername ?? "N/A" },
          { id: "email", header: "Email", renderCell: (receivedFriendRequests) => receivedFriendRequests.requesterEmail ?? "N/A" },
          { id: "created_at", header: "Requested at", renderCell: (receivedFriendRequests) => receivedFriendRequests.createdAt ?? "N/A" },
          {
            id: "actions",
            header: "Actions",
            renderCell: (receivedFriendRequests) => (
              <IncomingRequestActions
                userId={userId}
                requesterId={receivedFriendRequests.requesterId ?? ""}
              />
            ),
          },
        ]}
        rows={receivedFriendRequests.friendRequestsReceived}
        rowKey={(receivedFriendRequests) => receivedFriendRequests.friendRequestId}
        // loading={receivedFriendRequests.loading}
        error={receivedFriendRequestsError ?? undefined}
        emptyState="You do not have any incoming friend requests."
      />

      <FlexibleTable
        title="Outgoing Friend Requests"
        columns={[
          { id: "username", header: "Username", renderCell: (sentFriendRequests) => sentFriendRequests.receiverUsername ?? "N/A" },
          { id: "email", header: "Email", renderCell: (sentFriendRequests) => sentFriendRequests.receiverEmail ?? "N/A" },
          { id: "date", header: "Requested at", renderCell: (sentFriendRequests) => sentFriendRequests.createdAt ?? "N/A" },
          {
            id: "actions",
            header: "Actions",
            renderCell: (sentFriendRequests) => (
              <OutgoingRequestActions
                userId={userId}
                receiverId={sentFriendRequests.receiverId}
              />
            ),
          },
        ]}
        rows={sentFriendRequests.friendRequestsSent}
        rowKey={(sentFriendRequests) => sentFriendRequests.friendRequestId}
        // loading={sentFriendRequests.loading}
        error={sentFriendRequestsError ? "Could not load outgoing friend requests." : undefined}
        emptyState="You have not sent any friend requests."
      />
    </div>
  );
}
