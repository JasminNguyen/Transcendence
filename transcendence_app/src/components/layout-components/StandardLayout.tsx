import { HeaderLandingPage } from "./Header";
import { Footer } from "./Footer";
import type { ReactNode } from "react";

interface StandardLayoutProps {
  children: ReactNode;
  className?: string;
}

/**
 * StandardLayout - Reusable layout wrapper with header and footer
 * Used for public marketing pages and authenticated app pages
 * 
 * @param children - Page content to render between header and footer
 * @param className - Optional className to override default main container styles
 */
export function StandardLayout({ children, className }: StandardLayoutProps) {
  return (
    <>
      <HeaderLandingPage />
      <main className={className || "max-w-7xl mx-auto p-6 space-y-20"}>
        {children}
      </main>
      <Footer />
    </>
  );
}
