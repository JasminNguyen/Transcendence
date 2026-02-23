import { BenefitSection } from "../../components/landingPageSections/BenefitSection";
import { SignUpSection,  } from "../../components/landingPageSections/SignUpSection";
import { LogInSection } from "../../components/landingPageSections/LogInSection";
import { RecipesSection } from "../../components/landingPageSections/RecipesSection";
import { RecipesClient } from "../../components/landingPageSections/UseRecipesTest";
import { getAllRecipes } from "../../lib/recipes/server_side/gettersRecipe";

/**
 * Home page - Uses StandardLayout from (public) route group
 */
export default async function Home() {
  const recipes = await getAllRecipes();
	return (
    <>
      <BenefitSection />

      <SignUpSection />

      <LogInSection />

      <RecipesSection recipes={ recipes } />

      <RecipesClient />
    </>
  );
}

