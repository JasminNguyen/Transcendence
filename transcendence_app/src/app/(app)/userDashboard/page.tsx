import checkUserLoggedIn from "../../lib/authCookie"; 
import LogoutButton from "./LogoutButton";
import { HeaderLandingPage } from "../../components/layoutComponents/Header";
import { Footer } from "../../components/layoutComponents/Footer";


/**
 * @brief user dashboard for testing purposes only (checks whether the user is logged in, and redirects to /login if not)
 * @param none
 * @returns an JSX element 
 */
export default async function UserDashboard() {

  let user = await checkUserLoggedIn();

  return (
	  <>
    <HeaderLandingPage />
      <main className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
      <h1>Dashboard</h1>
      <p>Welcome, {user.username}</p>
      <LogoutButton />
    </main>
    <Footer />
    </>
  );
}
