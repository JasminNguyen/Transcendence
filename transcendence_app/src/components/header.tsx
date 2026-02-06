import { Logo } from './logo'

export function Header()
{
	return (<header class="bg-yellow-200 text-gray-800 font-poppins p-6">
  <h1 class="text-4xl font-bold">Bienvenue sur notre site !</h1>
  <p class="text-lg mt-2">Une landing page douce et chaleureuse.</p>
  <button class="mt-4 bg-pink-200 text-gray-800 px-6 py-2 rounded-lg hover:bg-pink-300 transition">
    Commencer
  </button>
	</header>);
}

export function HeaderLandingPage()
{
	return (
      <header className="bg-orange-300 text-gray-800 font-poppins p-6">
        	<div className="max-w-7xl mx-auto relative flex items-center">
		<Logo className="hidden md:block" />
          	<h1 className="absolute left-1/2 -translate-x-1/2 font-extrabold mb-4 text-pink-300 text-center whitespace-nowrap sm:text-7xl md:text-7xl lg:text-8xl">Welcome !</h1>
        	</div>
	</header>
	);
}
