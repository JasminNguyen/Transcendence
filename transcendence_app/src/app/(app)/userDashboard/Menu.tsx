import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";

export function Menu() {
  return (
    <div>
    <h2 className="text-3xl font-bold text-center mt-10">Recipe Section </h2>

    <Grid className="mt-10" sm={2} md={2} lg={2}>
      <Card
        href="/recipeBrowser"
        design={{ color: "bg-pink-200", title: "Find New Recipes", text: "" }}
      />
      <Card
        href="/my_recipes"
        design={{ color: "bg-purple-200", title: "Look Your Recipes", text: "" }}
      />
      <Card
        href="/recipeInput"
        design={{ color: "bg-yellow-100", title: "Add New Recipes", text: "" }}
      />
      <Card href="/fridge" design={{ color: "bg-red-200", title: "Generate New Recipes", text: "" }} />
    </Grid>
    <h2 className="text-3xl font-bold text-center mt-10">User Section </h2>
    <Grid className="mt-10" sm={3} md={3} lg={3}>
      <Card href="/profile" design={{ color: "bg-blue-200", title: "Your Profile", text: "" }} />
      <Card
        href="/friend-browser"
        design={{ color: "bg-green-200", title: "Your Friends", text: "" }}
      />
      <Card
        href="/user-browser"
        design={{ color: "bg-blue-200", title: "Find New Friends", text: "" }}
      />

    </Grid>
    </div>
  );
}
