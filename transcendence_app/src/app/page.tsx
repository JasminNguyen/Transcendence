//what do we want on the front page ?
//two buttons to link different page
//header with login and subscribe button 
//footer classic one for know
// pages/index.tsx
import Head from "next/head";
import { Footer } from "../components/footer"
import { HeaderLandingPage } from "../components/header"
import { Card } from "../components/card"


export default function Home() {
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

        <section id="signup" className="text-center bg-orange-100 rounded-xl p-10">
          <h2 className="text-3xl font-bold mb-4 text-pink-300">Inscrivez-vous maintenant !</h2>
          <p className="mb-6 text-gray-700">Recevez des mises à jour et des offres spéciales.</p>
          <button className="bg-green-200 text-gray-800 px-6 py-3 rounded-lg hover:bg-green-300 transition">
            S’inscrire
          </button>
        </section>
      </main>

      <footer className="bg-orange-300 text-gray-800 p-6 text-center font-poppins">
        © 2026 MonSite. Tous droits réservés.
      </footer>
    </>
  );
}

