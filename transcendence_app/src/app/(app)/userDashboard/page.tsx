import checkUserLoggedIn from "../../../lib/authCookie";
import LogoutButton from "./LogoutButton";
import TwoFactorAuthToggle from "./TwoFactorAuthToggle";
import { Menu } from "./Menu";

/**
 * User dashboard
 * Checks whether the user is logged in, and redirects to /login if not
 * @returns JSX element
 */
export default async function UserDashboard() {
  const user = await checkUserLoggedIn();

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      <h1>Dashboard</h1>
      <p>Welcome, {user.username}</p>
      <LogoutButton />
      <br></br>
      <br></br>
      <TwoFactorAuthToggle twoFactorEnabled={user.twoFactorEnabled} />
    </div>
  );
}
