import { BenefitSection } from "../components/landingPageSections/BenefitSection";
import { SignInSection, LogInSection } from "../components/landingPageSections/SignInSection";
import { RecipesSection } from "../components/landingPageSections/RecipesSection";
import { HeaderLandingPage } from "../components/layoutComponents/Header";
import { Footer } from "../components/layoutComponents/Footer";
import { RecipesClient } from "../components/landingPageSections/client_side_useRecipe_test";
import { getAllRecipes } from "../lib/recipes/server_side/gettersRecipe";
import { RecipesFields } from "../components/reusableComponents/RecipesFields";

export default async function Home() {
  const recipes = await getAllRecipes();
	return (
    <>
      <HeaderLandingPage /> 
      
      <main className="max-w-7xl mx-auto p-6 space-y-20">

        <BenefitSection />

        <SignInSection />

        <LogInSection />

        <RecipesSection recipes={ recipes } />
    <RecipesFields
    fields={["id", "name", "descShort"]} // any fields you want to show
    where={{ id: { gt: 0, lt: 5 } }}    // optional filter
    />
	<RecipesClient />

      </main>
      <Footer />
    </>
  );
}

