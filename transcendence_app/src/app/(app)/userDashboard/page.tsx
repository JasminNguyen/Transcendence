import checkUserLoggedIn from "../../../lib/authCookie";
import LogoutButton from "./LogoutButton";
import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";

/**
 * User dashboard
 * Checks whether the user is logged in, and redirects to /login if not
 * @returns JSX element 
 */
export default async function UserDashboard() {
  let user = await checkUserLoggedIn();

  return (
    <div className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
  		<h1 className="text-4xl font-bold text-gray-900">
  		  Welcome, {user.username} !
  		</h1>

  		<Grid className="mt-10" sm={2} md={2} lg={2}>
  		  <Card
  		    href="/recipeBrowser"
  		    design={{ color: "bg-pink-200", title: "Recipe Browser", text: "" }}
  		  />
  		  <Card
  		    href="/userRecipe"
  		    design={{ color: "bg-purple-200", title: "Your Recipes", text: "" }}
  		  />
  		  <Card
  		    href="/userAccount"
  		    design={{ color: "bg-blue-200", title: "Your Account", text: "" }}
  		  />
  		  <Card
  		    href="/Community"
  		    design={{ color: "bg-green-200", title: "Community", text: "" }}
  		  />
  		</Grid>

  		<div className="mt-6">
  		  <LogoutButton />
  		</div>
    </div>
  );
}
