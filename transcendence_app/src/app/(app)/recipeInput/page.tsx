import { WrappedInputForm } from "./WrappedInputForm";
import checkUserLoggedIn from "@/lib/authCookie";

export default async function RecipeInputPage() {
  await checkUserLoggedIn();
  return <WrappedInputForm />;
}
