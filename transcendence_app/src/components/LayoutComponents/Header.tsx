import { Logo } from '../layoutComponents/Logo'

type HeaderProps = {
	colorBackground?: string;
	colorText?: string;
	textTitle?: string;
};

/**
 * function to create a header component with customizable background color, text color, and title. 
 * It includes a logo and centers the title text over the header. 
 * The component uses Tailwind CSS for styling and allows for responsive design with different text sizes on various screen widths.
 */
export function Header({
	colorBackground = "bg-orange-300",
	colorText = "text-pink-300",
	textTitle = "AI Recipe Generator",
}: HeaderProps) {
	return (
		<header className={`${colorBackground}`}>
			<div className="max-w-7xl mx-auto relative flex items-center">
				<Logo className="hidden md:block transition-transform duration-300 hover:rotate-6" />
				<h1 className={`absolute left-1/2 -translate-x-1/2 font-extrabold mb-4 ${colorText} text-center whitespace-nowrap sm:text-7xl md:text-7xl lg:text-8xl`}>{textTitle}</h1>
			</div>
		</header>
	);
}