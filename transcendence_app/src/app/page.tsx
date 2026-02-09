import { BenefitSection } from "../components/benefitSection"
import { SignInSection } from "../components/signInSection"
import { RecipesSection } from "../components/recipesSection"

import { getRecipes } from "../lib/getRecipeFromDb"

export default async function Home() {
    const recipes = await getRecipes(); // server-side fetch
	return (
    <>
      <BenefitSection />

      <SignInSection />
      
      <RecipesSection recipes={ recipes } />
    </>
  );
}

