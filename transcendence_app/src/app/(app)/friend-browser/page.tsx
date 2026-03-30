/**
 * Server entry for the user-browser page route.
 * It validates authentication, then delegates UI rendering to `UserBrowserView`.
 */
import checkUserLoggedIn from "@/lib/authCookie";
import UserBrowserView from "./FriendsBrowserView";
import getFriendRequestReceived from "@/lib/friends/server/getReceivedFriendRequests";
import getFriendRequestSent from "@/lib/friends/server/getSentFriendRequests";
import getFriendships from "@/lib/friends/server/getFriendships";
import { ReceivedFriendRequestsData } from "@/lib/friends/types";
import { SentFriendRequestsData } from "@/lib/friends/types";
import { FriendshipsData } from "@/lib/friends/types";

/**
 * Verifies that the current request has a valid logged-in user.
 * If auth check passes, renders the client-side browser view; otherwise the auth utility
 * handles redirect/denial behavior.
 * @return The authenticated user browser client view.
 */

export default async function FriendsBrowser() {
  const user = await checkUserLoggedIn();
  const userId = user?.id;

  if (!userId) {
    // This case should be handled by checkUserLoggedIn, but we add this safeguard to satisfy TypeScript and ensure we don't render the view without a user ID.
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
    console.error("Error fetching received friend requests:", error);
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
    console.error("Error fetching sent friend requests:", error);
    sentFriendRequestsError = "Could not load outgoing friend requests.";
  }

  let Friendships: FriendshipsData = {
    friendships: [],
    total: 0,
  };
  let FriendshipsError: string | null = null;

  return (
    <UserBrowserView 
      userId={userId} 
      receivedFriendRequests={receivedFriendRequests}
      receivedFriendRequestsError={receivedFriendRequestsError}
      sentFriendRequests={sentFriendRequests}
      sentFriendRequestsError={sentFriendRequestsError}
      Friendships={Friendships}
      FriendshipsError={FriendshipsError}
    />
  );
}
