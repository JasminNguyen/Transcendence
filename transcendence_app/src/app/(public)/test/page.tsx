import { RecipesSection } from "../../../components/landing-page-sections/RecipesSection";
import { RecipesClient } from "../../../components/landing-page-sections/UseRecipesTest";
import { getAllRecipes } from "../../../lib/recipes/server_side/gettersRecipe";

export default async function Home() {
  const recipes = await getAllRecipes();
	return (
    <>
      <main className="max-w-7xl mx-auto p-6 space-y-20">
	      <RecipesClient />                       {/*useRecipes*/}
      </main>
    </>
  );
}

