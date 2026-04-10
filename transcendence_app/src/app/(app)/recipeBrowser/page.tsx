/**
 * Server route entry for `/recipeBrowser`.
 * Enforces authentication before any client recipe-browser UI is returned.
 */
import checkUserLoggedIn from "@/lib/authCookie";
import RecipeBrowserView from "./internal/RecipeBrowserView";

/**
 * Verifies that the current request has a valid logged-in user.
 * If auth check passes, renders the client-side browser view; otherwise the auth utility
 * handles redirect/denial behavior.
 * @return The authenticated recipe browser client view.
 */
export default async function RecipeBrowser() {
  await checkUserLoggedIn();

  return <RecipeBrowserView />;
}
