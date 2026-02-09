import Head from "next/head";
import { Footer } from "../components/footer"
import { HeaderLandingPage } from "../components/header"
import { Card } from "../components/card"
import { SignInSection } from "../components/signInSection"
import { RecipeFront } from "../components/recipeFront"
import { getRecipeById } from "../lib/getRecipeById"

export default function Home() {
	const recipe = getRecipeById(0);
  return (
    <>
      <Head>
        <title>Landing Page Pastel</title>
      </Head>
      	<HeaderLandingPage />
        <main className="max-w-7xl mx-auto p-6 space-y-20">
        	<section id="features" className="grid md:grid-cols-3 gap-6">
			<Card design={{ color: "bg-pink-200", title: "Amazing recipies !", text: "Healthy and for every budget !"}} />
			<Card design={{ color: "bg-green-200", title: "Great community !", text: "Speak with your cooking friends ! "}} />
			<Card design={{ color: "bg-blue-200", title: "AI features !", text: "Scan your fridge and get a YAMI Meal !"}} />
        	</section>
      </main>
	<SignInSection />
	<RecipeFront  recipe={recipe}/>
      <footer className="bg-orange-300 text-gray-800 p-6 text-center font-poppins">
        © 2026 MonSite. Tous droits réservés.
      </footer>
    </>
  );
}

