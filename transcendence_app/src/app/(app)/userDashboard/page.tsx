import checkUserLoggedIn from "../../../lib/authCookie";
import LogoutButton from "./LogoutButton";
import TwoFactorAuthToggle from "./TwoFactorAuthToggle";
import { Menu } from "./Menu";
import TwoFactorAuthToggle from "./TwoFactorAuthToggle";

/**
 * User dashboard
 * Checks whether the user is logged in, and redirects to /login if not
 * @returns JSX element
 */
export default async function UserDashboard() {
  const user = await checkUserLoggedIn();

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-bold text-gray-900">Welcome, {user.username} ! </h1>
      <Menu />
      <div className="mt-6">
        <TwoFactorAuthToggle twoFactorEnabled={user.twoFactorEnabled} />
      </div>
      <br />
      <LogoutButton />
    </div>
  );
}
