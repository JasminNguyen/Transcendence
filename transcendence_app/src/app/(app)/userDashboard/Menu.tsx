import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";

export function Menu() {
  return (
    <Grid className="mt-10" sm={2} md={2} lg={2}>
      <Card
        href="/recipeBrowser"
        design={{ color: "bg-pink-200", title: "Recipe Browser", text: "" }}
      />
      <Card
        href="/testRecipeImageUpload"
        design={{ color: "bg-purple-200", title: "Your Recipes", text: "" }}
      />
      <Card
        href="/userDashboard/profile"
        design={{ color: "bg-blue-200", title: "Your profile", text: "" }}
      />
      <Card
        href="/user-browser"
        design={{ color: "bg-blue-200", title: "Find friends", text: "" }}
      />
      <Card
        href="/friend-browser"
        design={{ color: "bg-pink-200", title: "Community", text: "" }}
      />
    </Grid>
  );
}
