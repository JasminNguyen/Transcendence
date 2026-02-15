import { BenefitSection } from "../components/LandingPageSections/BenefitSection"
import { SignInSection, LogInSection } from "../components/LandingPageSections/SignInSection"
import { RecipesSection } from "../components/LandingPageSections/RecipesSection"

import { getRecipes } from "./api/recipes/route"

export default async function Home() {
    const recipes = await getRecipes();
	return (
    <>
      <BenefitSection />

      <SignInSection />

      <LogInSection />

      <RecipesSection recipes={ recipes } />
    </>
  );
}

