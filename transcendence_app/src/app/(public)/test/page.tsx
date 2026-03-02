import { RecipesClient } from "../../../components/landing-page-sections/UseRecipesTest";

export default async function Home() {
	return (
    <>
      <main className="max-w-7xl mx-auto p-6 space-y-20">
	      <RecipesClient />                       {/*useRecipes*/}
      </main>
    </>
  );
}

