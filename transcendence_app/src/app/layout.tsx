import "./globals.css";

import { HeaderLandingPage } from "../components/LayoutComponents/Header"
import { Footer }	from "../components/LayoutComponents/Footer"

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
      	<HeaderLandingPage /> 
        <main className="max-w-7xl mx-auto p-6 space-y-20">
          {children}
	</main>
	<Footer />
      </body>
    </html>
  );
}
