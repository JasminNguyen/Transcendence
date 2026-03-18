import checkUserLoggedIn from "@/lib/authCookie";
import RecipeBrowserView from "./internal/RecipeBrowserView";

export default async function RecipeBrowser() {
  await checkUserLoggedIn();

  return <RecipeBrowserView />;
}
