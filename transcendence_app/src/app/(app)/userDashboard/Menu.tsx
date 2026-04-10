import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";
import TwoFactorAuthToggle from "./TwoFactorAuthToggle";
import checkUserLoggedIn from "../../../lib/authCookie";

export async function Menu() {
  const user = await checkUserLoggedIn();
  return (
    <div>
      <h2 className="mt-6 mb-8 text-2xl font-bold text-teal-700">Your World of Recipe Sharing</h2>
      <Grid className="mt-10" sm={2} md={2} lg={2}>
        <Card
          href="/recipeBrowser"
          design={{ color: "bg-pink-200", title: "Recipe Browser", text: "" }}
        />
        <Card
          href="/testRecipeImageUpload"
          design={{ color: "bg-purple-200", title: "Your Recipes", text: "" }}
        />
      </Grid>
      <h2 className="mt-6 mb-8 text-2xl font-bold text-teal-700">Manage Your Profile</h2>
      <Grid className="mt-10" sm={2} md={2} lg={2}>
        <Card
          href="/userDashboard/profile"
          design={{ color: "bg-blue-200", title: "Your profile", text: "" }}
        />
        <TwoFactorAuthToggle twoFactorEnabled={user.twoFactorEnabled} />
      </Grid>
      <h2 className="mt-6 mb-8 text-2xl font-bold text-teal-700">Manage Your Community</h2>
      <Grid className="mt-10" sm={2} md={2} lg={2}>
        <Card
          href="/user-browser"
          design={{ color: "bg-blue-200", title: "Find New Friends", text: "" }}
        />
        <Card
          href="/friend-browser"
          design={{ color: "bg-pink-200", title: "See Your Friends", text: "" }}
        />
      </Grid>
    </div>
  );
}
