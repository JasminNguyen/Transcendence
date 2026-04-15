import checkUserLoggedIn from "@/lib/authCookie";
import MyRecipesView from "./MyRecipesView";

/**
 * Server page for the user's recipes route.
 * Ensures authentication and passes the signed-in user's identity to the view.
 */
export default async function MyRecipesPage() {
  const user = await checkUserLoggedIn();

  return <MyRecipesView authorId={user.id} authorUsername={user.username} />;
}
