/**
 * Server entry for the user-browser page route.
 * It validates authentication, then delegates UI rendering to `UserBrowserView`.
 */
import checkUserLoggedIn from "@/lib/authCookie";
import UserBrowserView from "./UserBrowserView";

/**
 * Verifies that the current request has a valid logged-in user.
 * If auth check passes, renders the client-side browser view; otherwise the auth utility
 * handles redirect/denial behavior.
 * @return The authenticated user browser client view.
 */

export default async function UserBrowser() {
  await checkUserLoggedIn();

  return <UserBrowserView />;
}
