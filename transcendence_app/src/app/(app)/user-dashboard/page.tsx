import checkUserLoggedIn from "../../../lib/authCookie";
import LogoutButton from "./LogoutButton";
import { Menu } from "./Menu";
import { WelcomeTitle } from "./WelcomeTitle";

/**
 * User dashboard
 * Checks whether the user is logged in, and redirects to /login if not
 * @returns JSX element
 */
export default async function UserDashboard() {
  const user = await checkUserLoggedIn();

  return (
    <div className="flex min-h-screen flex-col bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      <WelcomeTitle username={user.username} />
      <Menu />
      <div className="mt-10 flex items-center justify-center gap-y-4">
        <LogoutButton />
      </div>
    </div>
  );
}
