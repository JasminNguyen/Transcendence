import { BenefitSection } from "../components/BenefitSection"
import { SignInSection } from "../components/SignInSection"
import { RecipesSection } from "../components/RecipesSection"

import { getRecipes } from "../lib/getRecipeFromDb"

export default async function Home() {
    const recipes = await getRecipes();
	return (
    <>
      <BenefitSection />

      <SignInSection />
      
      <RecipesSection recipes={ recipes } />
    </>
  );
}

