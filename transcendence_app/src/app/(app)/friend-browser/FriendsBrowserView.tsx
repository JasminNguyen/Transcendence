"use client";

import { useEffect, useState } from "react";

/**
 * Client view for the friend-browser page.
 *
 * This component does not fetch data on its own at the moment. Instead, the
 * server route loads the friendship and friend-request data first and passes
 * the prepared results into this component as props.
 *
 * The UI then renders three separate tables:
 * - accepted friendships
 * - incoming friend requests
 * - outgoing friend requests
 *
 * The shared table component handles horizontal overflow for smaller
 * screens, and this view chooses between desktop-table and stacked-card
 * rendering based on the active viewport so only one layout tree is mounted.
 *
 * CONSIDERATIONS:
 * the uncommented code within this file was kept as a reference for the intended data flow and structure of the client view,
 * but as there is no user-side search or filtering functionality yet, the data is currently passed in from the server route and rendered directly.
 * The commented-out code shows how the client view would load and manage its own data using a custom hook.
 *
 */

// import useFriendBrowser from "@/lib/friends/client/useFriendBrowser";
import { BackButton } from "@/components/reusable-components/BackButton";
import FlexibleTable from "@/components/reusable-components/FlexibleTable";
import FriendActions from "./actions/FriendActions";
import IncomingRequestActions from "./actions/IncomingRequestActions";
import OutgoingRequestActions from "./actions/OutgoingRequestActions";
import type { ReceivedFriendRequestsData } from "@/lib/friends/types";
import type { SentFriendRequestsData } from "@/lib/friends/types";
import type { FriendshipsData } from "@/lib/friends/types";

const DESKTOP_TABLE_QUERY = "(min-width: 768px)";

/**
 * Chooses the active friend-browser table mode from the current viewport width.
 *
 * This prevents the shared table from mounting both desktop and mobile row
 * content at the same time. Only one render tree is active for a given viewport.
 *
 * @returns `"scroll"` for desktop-sized viewports and `"stack"` for smaller screens.
 */
function useFriendsTableMode(): "scroll" | "stack" {
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_TABLE_QUERY);

    const updateMode = (event?: MediaQueryListEvent) => {
      setIsDesktop(event?.matches ?? mediaQuery.matches);
    };

    updateMode();

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", updateMode);

      return () => {
        mediaQuery.removeEventListener("change", updateMode);
      };
    }

    mediaQuery.onchange = updateMode;

    return () => {
      mediaQuery.onchange = null;
    };
  }, []);

  return isDesktop ? "scroll" : "stack";
}

/**
 * brief - Formats a timestamp into a human-readable local string.
 *
 * Returns `null` when the value is missing so callers can provide their own
 * fallback label (for example "N/A" in request tables).
 * Returns "Unknown" only when a value exists but is not a valid date.
 * Request timestamps are wrapped in `<time>` elements at render sites so the
 * browser still gets machine-readable datetime values.
 * @param timestamp
 * @returns - A localized human-readable date/time string, "Unknown" for invalid values, or null when missing.
 */
function dateFormatter(timestamp: string | null | undefined): string | null {
  if (!timestamp) {
    return null;
  }

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleString();
}

/**
 * brief - A React component that displays the online status of a friend. If the friend is currently online, 
 * it shows a green "Online" badge. If the friend is offline, it shows the last seen time formatted as a human-readable string. 
 * If the last seen time is missing or invalid, it indicates that there is no recent activity.
 * @param param0
 * @returns
 */
function OnlineStatusBadge({
  isOnline,
  lastSeenAt,
}: {
  isOnline: boolean;
  lastSeenAt: string | null;
}) {
  if (isOnline) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
        Online
      </span>
    );
  }

  if (!lastSeenAt) {
    return <span className="text-sm text-gray-500">No recent activity</span>;
  }

  return (
    <span className="text-sm text-gray-500" suppressHydrationWarning>
      Last seen {dateFormatter(lastSeenAt) ?? "N/A"}
    </span>
  );
}

/**
 * Props passed from the server page into the friend-browser client view.
 *
 * Each dataset already has the shape needed by the tables, plus a matching
 * error value that can be shown when loading on the server failed.
 */
type FriendsBrowserViewProps = {
  userId: string;
  receivedFriendRequests: ReceivedFriendRequestsData;
  receivedFriendRequestsError: string | null;
  sentFriendRequests: SentFriendRequestsData;
  sentFriendRequestsError: string | null;
  friends: FriendshipsData;
  friendsError: string | null;
};

/**
 * Renders the friend-browser tables and their row actions.
 *
 * The `friends`, `receivedFriendRequests`, and `sentFriendRequests` props are
 * wrapper objects that contain arrays of row data. Each `renderCell` callback
 * receives one row from the corresponding array, not the whole wrapper object.
 * The view assigns per-column width and wrapping classes for desktop tables,
 * mobile labels for stacked cards, and a viewport-aware render mode so the
 * same data remains readable across breakpoints without duplicating row actions.
 *
 * @param props Server-prepared friend-browser datasets and related error states.
 * @returns The client-side friend-browser view with one responsive table per section.
 */
export default function FriendsBrowserView({
  userId,
  receivedFriendRequests,
  receivedFriendRequestsError,
  sentFriendRequests,
  sentFriendRequestsError,
  friends,
  friendsError,
}: FriendsBrowserViewProps) {
  const tableClassName = "min-w-[840px] w-full table-fixed";
  const nameCellClassName = "break-words";
  const statusOrDateHeaderClassName = "w-[22%]";
  const actionHeaderClassName = "w-px whitespace-nowrap";
  const actionCellClassName = "whitespace-nowrap";
  const tableResponsiveMode = useFriendsTableMode();

  // const selectedFields: Array<"id" | "username" | "email"> = ["id", "username", "email"];

  // const { friendships } = useFriendBrowser(userId, {
  // selectedFields,
  // });

  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="w-full">
          <BackButton href="/user-dashboard" />
        </div>
        <h1 className="text-3xl font-bold text-gray-800 sm:text-4xl">
          Manage your recipe-sharing network
        </h1>

        <FlexibleTable
          title="Friends"
          responsiveMode={tableResponsiveMode}
          tableClassName={tableClassName}
          columns={[
            {
              id: "username",
              header: "Username",
              mobileLabel: "Friend",
              headerClassName: "w-[18%]",
              cellClassName: nameCellClassName,
              renderCell: (friend) => friend.friendUsername ?? "N/A",
            },
            {
              id: "country",
              header: "Country",
              mobileLabel: "Country",
              headerClassName: "w-[18%]",
              cellClassName: nameCellClassName,
              renderCell: (friend) => friend.friendCountry ?? "—",
            },
            {
              id: "status",
              header: "Online Status",
              mobileLabel: "Status",
              headerClassName: statusOrDateHeaderClassName,
              renderCell: (friend) => (
                <OnlineStatusBadge isOnline={friend.isOnline} lastSeenAt={friend.lastSeenAt} />
              ),
            },
            {
              id: "actions",
              header: "Actions",
              mobileLabel: "Manage",
              headerClassName: actionHeaderClassName,
              cellClassName: actionCellClassName,
              renderCell: (friend) => (
                <FriendActions
                  userId={userId}
                  friendId={friend.friendId ?? ""}
                  // recipesHref={friend.friendId ? `/recipes?userId=${friend.friendId}` : undefined}
                />
              ),
            },
          ]}
          rows={friends.friendships}
          rowKey={(friend) => friend.friendId}
          // loading={friends.loading}
          error={friendsError ? "Could not load friends." : undefined}
          emptyState="You do not have any friends yet."
        />

        <FlexibleTable
          title="Incoming Friend Requests"
          responsiveMode={tableResponsiveMode}
          tableClassName={tableClassName}
          columns={[
            {
              id: "username",
              header: "Username",
              mobileLabel: "From",
              headerClassName: "w-[18%]",
              cellClassName: nameCellClassName,
              renderCell: (receivedFriendRequest) =>
                receivedFriendRequest.requesterUsername ?? "N/A",
            },
            {
              id: "country",
              header: "Country",
              mobileLabel: "Country",
              headerClassName: "w-[18%]",
              cellClassName: nameCellClassName,
              renderCell: (receivedFriendRequest) => receivedFriendRequest.requesterCountry ?? "—",
            },
            {
              id: "created_at",
              header: "Requested at",
              mobileLabel: "Requested",
              headerClassName: statusOrDateHeaderClassName,
              cellClassName: "whitespace-nowrap",
              renderCell: (receivedFriendRequest) => (
                <time
                  dateTime={receivedFriendRequest.createdAt ?? undefined}
                  suppressHydrationWarning
                >
                  {dateFormatter(receivedFriendRequest.createdAt) ?? "N/A"}
                </time>
              ),
            },
            {
              id: "actions",
              header: "Actions",
              mobileLabel: "Respond",
              headerClassName: actionHeaderClassName,
              cellClassName: actionCellClassName,
              renderCell: (receivedFriendRequest) => (
                <IncomingRequestActions
                  userId={userId}
                  requesterId={receivedFriendRequest.requesterId ?? ""}
                />
              ),
            },
          ]}
          rows={receivedFriendRequests.friendRequestsReceived}
          rowKey={(receivedFriendRequest) => receivedFriendRequest.friendRequestId}
          // loading={receivedFriendRequests.loading}
          error={receivedFriendRequestsError ?? undefined}
          emptyState="You do not have any incoming friend requests."
        />

        <FlexibleTable
          title="Outgoing Friend Requests"
          responsiveMode={tableResponsiveMode}
          tableClassName={tableClassName}
          columns={[
            {
              id: "username",
              header: "Username",
              mobileLabel: "To",
              headerClassName: "w-[18%]",
              cellClassName: nameCellClassName,
              renderCell: (sentFriendRequest) => sentFriendRequest.receiverUsername ?? "N/A",
            },
            {
              id: "country",
              header: "Country",
              mobileLabel: "Country",
              headerClassName: "w-[18%]",
              cellClassName: nameCellClassName,
              renderCell: (sentFriendRequest) => sentFriendRequest.receiverCountry ?? "—",
            },
            {
              id: "date",
              header: "Requested at",
              mobileLabel: "Requested",
              headerClassName: statusOrDateHeaderClassName,
              cellClassName: "whitespace-nowrap",
              renderCell: (sentFriendRequest) => (
                <time dateTime={sentFriendRequest.createdAt ?? undefined} suppressHydrationWarning>
                  {dateFormatter(sentFriendRequest.createdAt) ?? "N/A"}
                </time>
              ),
            },
            {
              id: "actions",
              header: "Actions",
              mobileLabel: "Manage",
              headerClassName: actionHeaderClassName,
              cellClassName: actionCellClassName,
              renderCell: (sentFriendRequest) => (
                <OutgoingRequestActions userId={userId} receiverId={sentFriendRequest.receiverId} />
              ),
            },
          ]}
          rows={sentFriendRequests.friendRequestsSent}
          rowKey={(sentFriendRequest) => sentFriendRequest.friendRequestId}
          // loading={sentFriendRequests.loading}
          error={sentFriendRequestsError ? "Could not load outgoing friend requests." : undefined}
          emptyState="You have not sent any friend requests."
        />
        <div className="w-full">
          <BackButton href="/user-dashboard" />
        </div>
      </div>
    </div>
  );
}
