import { Card } from "../../../components/reusable-components/Card";
import { Grid } from "../../../components/reusable-components/Grid";

type MenuProps = {
  isAdmin?: boolean;
};

export function Menu({ isAdmin = false }: MenuProps) {
  return (
    <Grid className="mt-10" sm={2} md={2} lg={2}>
      <Card
        href="/recipeBrowser"
        design={{ color: "bg-pink-200", title: "Recipe Browser", text: "" }}
      />
      <Card design={{ color: "bg-purple-200", title: "Your Recipes", text: "" }} />
      <Card
        href="/userDashboard/profile"
        design={{ color: "bg-blue-200", title: "Your profile", text: "" }}
      />
      <Card design={{ color: "bg-green-200", title: "Community", text: "" }} />
      {isAdmin && (
        <Card
          href="/adminDashboard"
          design={{ color: "bg-red-200", title: "Admin Panel", text: "" }}
        />
      )}
    </Grid>
  );
}
