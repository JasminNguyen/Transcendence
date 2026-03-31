import checkUserLoggedIn from "@/lib/authCookie";
import MyRecipesView from "./MyRecipesView";

export default async function MyRecipesPage() {
  const user = await checkUserLoggedIn();

  return <MyRecipesView authorId={user.id} authorUsername={user.username} />;
}
