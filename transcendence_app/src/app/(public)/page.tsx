import { BenefitSection } from "../../components/landing-page-sections/BenefitSection";
import { SignUpSection } from "../../components/landing-page-sections/SignUpSection";
import { LogInSection } from "../../components/landing-page-sections/LogInSection";
import { RecipesSection } from "../../components/landing-page-sections/RecipesSection";
import { getAllRecipes } from "../../lib/recipes/server_side/gettersRecipe";
import { redirectIfAuthenticated } from "../../lib/authCookie";

// Home page depends on DB data; render at request time instead of during image build.
export const dynamic = "force-dynamic";

export default async function Home() {
  await redirectIfAuthenticated();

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
