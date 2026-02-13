import { BenefitSection } from "../components/LandingPageSections/BenefitSection"
import { SignInSection, LogInSection } from "../components/LandingPageSections/SignInSection"
import { RecipesSection } from "../components/LandingPageSections/RecipesSection"
import { HeaderLandingPage } from "../components/LayoutComponents/Header"
import { Footer } from "../components/LayoutComponents/Footer"
import { RecipesClient } from "./Server.tsx"
import { prisma } from "@/lib/prisma";

export default async function Home() {
  const recipes = await prisma.recipe.findMany({
    orderBy: { createdAt: "desc" },
  });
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

