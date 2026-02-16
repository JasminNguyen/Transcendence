import { BenefitSection } from "../components/LandingPageSections/BenefitSection";
import { SignInSection, LogInSection } from "../components/LandingPageSections/SignInSection";
import { RecipesSection } from "../components/LandingPageSections/RecipesSection";
import { HeaderLandingPage } from "../components/LayoutComponents/Header";
import { Footer } from "../components/LayoutComponents/Footer";
import { RecipesClient } from "../components/LandingPageSections/client_side_useRecipe_test";
import { prisma } from "@/lib/prisma";
import { getAllRecipes } from "./api/helpers/recipes/server_side/getersRecipe";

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
	<RecipesClient />
      </main>
      <Footer />
    </>
  );
}

