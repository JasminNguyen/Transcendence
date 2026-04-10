import checkUserLoggedIn from "@/lib/authCookie";
import FridgeView from "./FridgeView";

/**
 * Server page for the fridge route.
 * Verifies the user is authenticated before rendering the fridge view.
 */
export default async function FridgePage() {
  await checkUserLoggedIn();
  return <FridgeView />;
}
