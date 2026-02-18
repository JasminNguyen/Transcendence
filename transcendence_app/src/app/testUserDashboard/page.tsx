import checkUserLoggedIn from "../../lib/authCookie"; //importing the function to check if the user is logged in (defined in another file)
import LogoutButton from "./LogoutButton"; //importing the logout button component (defined in another file)
/**
 * @brief user dashboard for testing purposes only (checks whether the user is logged in, and redirects to /signin if not)
 * @param none
 * @returns an JSX element 
 */
export default async function testUserDashboard() {


  let user = await checkUserLoggedIn(); //call the authCookie API route to check if the user is logged in (this will redirect to /signin if they are not logged in)

  return ( //display the dashboard with the user's username (but only if the session is valid)
    <main>
      <h1>Dashboard</h1>
      <p>Welcome, {user.username}</p>
      <LogoutButton />
    </main>
  );
}
