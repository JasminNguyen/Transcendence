import checkUserLoggedIn from "@/lib/authCookie";
import FridgeView from "./internal/FridgeView";

export default async function FridgePage() {
  await checkUserLoggedIn();
  return <FridgeView />;
}
