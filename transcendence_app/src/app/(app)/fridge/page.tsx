import checkUserLoggedIn from "@/lib/authCookie";
import FridgeView from "./FridgeView";

export default async function FridgePage() {
  await checkUserLoggedIn();
  return <FridgeView />;
}
