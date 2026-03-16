import { BenefitSection } from "../../components/landing-page-sections/BenefitSection";
import { SignUpSection } from "../../components/landing-page-sections/SignUpSection";
import { LogInSection } from "../../components/landing-page-sections/LogInSection";
import { RecipesSection } from "../../components/landing-page-sections/RecipesSection";
import { RecipesClient } from "../../components/landing-page-sections/UseRecipesTest";
import { getAllRecipes } from "../../lib/recipes/server_side/gettersRecipe";
import { getAuthenticatedUser } from "../../lib/authCookie";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

// Home page depends on DB data; render at request time instead of during image build.
export const dynamic = "force-dynamic";

export default async function Home() {
  const cookieStore = cookies();
  const hasAnyCookies = cookieStore.getAll().length > 0;

  const user = hasAnyCookies ? await getAuthenticatedUser() : null;

  if (user) {
    redirect("/userDashboard");
  }

  const recipes = await getAllRecipes();
  return (
    <>
      <BenefitSection />

      <SignUpSection />

      <LogInSection />

      <RecipesSection recipes={recipes} />
    </>
  );
}
