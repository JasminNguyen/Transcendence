/**
 * Server entry for the user-browser page route.
 * It validates authentication, then delegates UI rendering to `UserBrowserView`.
 */
import checkUserLoggedIn from "@/lib/authCookie";
import UserBrowserView from "./FriendsBrowserView";
import getFriendRequestReceived from "@/lib/friends/server/getReceivedFriendRequests";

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

  const receivedFriendRequests = await getFriendRequestReceived(userId);

  return <UserBrowserView userId={userId} receivedFriendRequests={receivedFriendRequests} />;
}
