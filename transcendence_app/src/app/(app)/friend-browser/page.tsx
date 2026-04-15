/**
 * Server route for the friend-browser page.
 *
 * This file checks that a user is logged in, loads the three friend-browser
 * datasets on the server, and passes the prepared results to the client view.
 */
import checkUserLoggedIn from "@/lib/authCookie";
import UserBrowserView from "./FriendsBrowserView";
import getFriendRequestReceived from "@/lib/friends/server/getReceivedFriendRequests";
import getFriendRequestSent from "@/lib/friends/server/getSentFriendRequests";
import getFriendships from "@/lib/friends/server/getFriendships";
import { ReceivedFriendRequestsData } from "@/lib/friends/types";
import { SentFriendRequestsData } from "@/lib/friends/types";
import { FriendshipsData } from "@/lib/friends/types";
import { logger } from "@/lib/logger";

/**
 * Loads all friend-browser data needed for the current logged-in user.
 *
 * The page fetches friendships, incoming friend requests, and outgoing friend
 * requests on the server. Each dataset has its own fallback value and error
 * message so one failing query does not stop the whole page from rendering.
 *
 * @returns The friend-browser client view with server-prepared props.
 */

export default async function FriendsBrowser() {
  const user = await checkUserLoggedIn();
  const userId = user?.id;

  if (!userId) {
    throw new Error("User ID is required to render the friends browser view");
  }

  let receivedFriendRequests: ReceivedFriendRequestsData = {
    friendRequestsReceived: [],
    total: 0,
  };
  let receivedFriendRequestsError: string | null = null;

  try {
    receivedFriendRequests = await getFriendRequestReceived(userId);
  } catch (error) {
    logger.error("Error fetching received friend requests:", error);
    receivedFriendRequestsError = "Could not load incoming friend requests.";
  }

  let sentFriendRequests: SentFriendRequestsData = {
    friendRequestsSent: [],
    total: 0,
  };
  let sentFriendRequestsError: string | null = null;

  try {
    sentFriendRequests = await getFriendRequestSent(userId);
  } catch (error) {
    logger.error("Error fetching sent friend requests:", error);
    sentFriendRequestsError = "Could not load outgoing friend requests.";
  }

  let friendships: FriendshipsData = {
    friendships: [],
    total: 0,
  };
  let friendshipsError: string | null = null;

  try {
    friendships = await getFriendships(userId);
  } catch (error) {
    logger.error("Error fetching friendships:", error);
    friendshipsError = "Could not load friends.";
  }

  return (
    <UserBrowserView
      userId={userId}
      receivedFriendRequests={receivedFriendRequests}
      receivedFriendRequestsError={receivedFriendRequestsError}
      sentFriendRequests={sentFriendRequests}
      sentFriendRequestsError={sentFriendRequestsError}
      friends={friendships}
      friendsError={friendshipsError}
    />
  );
}
