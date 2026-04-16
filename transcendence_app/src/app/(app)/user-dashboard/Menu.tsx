import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";

/*
  Menu component
  Displays the menu of the user dashboard, with links to the different sections of the app
*/
export function Menu() {
  return (
    <div>
      <h2 className="text-3xl font-bold text-center mt-10">Recipe Section</h2>

      <Grid className="mt-10" sm={1} md={2} lg={2} itemClassName="min-w-0">
        <Card
          href="/recipe-browser"
          design={{ color: "bg-pink-200", title: "Find Recipes", text: "" }}
        />
        <Card
          href="/my-recipes"
          design={{ color: "bg-purple-200", title: "Your Recipes", text: "" }}
        />
        <Card
          href="/recipe-input"
          design={{ color: "bg-yellow-100", title: "Add Recipes", text: "" }}
        />
        <Card href="/fridge" design={{ color: "bg-red-200", title: "Recipe Ideas", text: "" }} />
      </Grid>

      <h2 className="text-3xl font-bold text-center mt-10">User Section</h2>

      <Grid className="mt-10" sm={1} md={3} lg={3} itemClassName="min-w-0">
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
