import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";

export function Menu() {
  return (
    <Grid className="mt-10" sm={2} md={2} lg={2}>
      <Card
        href="/recipe-browser"
        design={{ color: "bg-pink-200", title: "Recipe Browser", text: "" }}
      />
      <Card
        href="/my-recipes"
        design={{ color: "bg-purple-200", title: "Your Recipes", text: "" }}
      />
      <Card href="/profile" design={{ color: "bg-blue-200", title: "Your Profile", text: "" }} />
      <Card
        href="/user-browser"
        design={{ color: "bg-blue-200", title: "Find New Friends", text: "" }}
      />
      <Card
        href="/friend-browser"
        design={{ color: "bg-green-200", title: "Your Friends", text: "" }}
      />
      <Card
        href="/recipeInput"
        design={{ color: "bg-yellow-100", title: "Add recipe", text: "" }}
      />
      <Card href="/fridge" design={{ color: "bg-red-200", title: "Generate recipe", text: "" }} />
    </Grid>
  );
}
