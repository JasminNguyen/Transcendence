import Link from "next/link";

interface MinimalLayoutProps {
  children: React.ReactNode;
  showLogo?: boolean;
}

/**
 * MinimalLayout - Simple layout for authentication pages
 * Features centered content with optional logo header
 * 
 * @param children - Page content (typically login/signup forms)
 * @param showLogo - Whether to display the logo header (default: true)
 */
export function MinimalLayout({ children, showLogo = true }: MinimalLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-100">
      {showLogo && (
        <header className="p-4">
          <Link href="/" className="text-2xl font-bold text-slate-900">
            🍳 AI Recipe Generator
          </Link>
        </header>
      )}
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          {children}
        </div>
      </main>
    </div>
  );
}
