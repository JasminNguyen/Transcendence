import { Logo } from './Logo'

type headerStyle = {
	colorBackground?: string;
};

export function HeaderLandingPage({	colorBackground = "bg-orange-300",
					}: headerStyle )
{
	return (
      <header className={`${colorBackground}`}>
        	<div className="max-w-7xl mx-auto relative justify-center flex items-center  ">
		<Logo className="block transition-transform duration-300 hover:rotate-6" />
        	</div>
	</header>
	);
}
