import checkUserLoggedIn from "../../../lib/authCookie"; 
import LogoutButton from "./LogoutButton";

/**
 * User dashboard - Uses StandardLayout from (app) route group
 * Checks whether the user is logged in, and redirects to /login if not
 * @returns JSX element 
 */
export default async function UserDashboard() {
  let user = await checkUserLoggedIn();

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      <h1>Dashboard</h1>
      <p>Welcome, {user.username}</p>
      <LogoutButton />
    </div>
  );
}
