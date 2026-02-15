import { Logo } from './Logo'

type headerStyle = {
	colorBackground?: string;
	colorText?: string;
	textTitle?: string;
};

export function HeaderLandingPage({	colorBackground = "bg-orange-300",
					colorText = "text-pink-300",
					textTitle = "Welcome !",
					}: headerStyle )
{
	return (
      <header className={`${colorBackground}`}>
        	<div className="max-w-7xl mx-auto relative flex items-center  ">
		<Logo className="hidden md:block transition-transform duration-300 hover:rotate-6" />
          	<h1 className={`absolute left-1/2 -translate-x-1/2 font-extrabold mb-4 ${colorText} text-center whitespace-nowrap sm:text-7xl md:text-7xl lg:text-8xl`}>{textTitle}</h1>
        	</div>
	</header>
	);
}

export function Header({	colorBackground = "bg-orange-300",
					colorText = "text-pink-300",
					textTitle = "User Profile !",
					}: headerStyle )
{
	return (
      <header className={`${colorBackground}`}>
        	<div className="max-w-7xl mx-auto relative flex items-center  ">
		<Logo className="hidden md:block transition-transform duration-300 hover:rotate-6" />
          	<h1 className={`absolute left-1/2 -translate-x-1/2 font-extrabold mb-4 ${colorText} text-center whitespace-nowrap sm:text-7xl md:text-7xl lg:text-8xl`}>{textTitle}</h1>
        	</div>
	</header>
	);
}