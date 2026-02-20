import { RecipesSection } from "../../components/landingPageSections/RecipesSection";
import { RecipesClient } from "../../components/landingPageSections/client_side_useRecipe_test";
import { getAllRecipes } from "../../lib/recipes/server_side/gettersRecipe";
import { RecipesFields, SelectFields } from "../../components/reusableComponents/RecipesFields";

export default async function Home() {
  const recipes = await getAllRecipes();
	return (
    <>
      
      <main className="max-w-7xl mx-auto p-6 space-y-20">

        <RecipesSection recipes={ recipes } />
    <RecipesFields
    	fields={["id", "name", "descShort"]}
    	where={{ id: { gt: 0, lt: 5 } }}
    />
	<RecipesFields
    		fields={[]}
    		where={{ id: { gt: 0, lt: 5 } }}
    	/>

	<RecipesFields
    		fields={["id"]}
    		where={{}}
    	/>

	<SelectFields />
	<RecipesClient />

      </main>
    </>
  );
}

