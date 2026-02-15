import "./globals.css"
// src/app/user/profile/layout.tsx
import type { Metadata } from "next";
import { Header } from "@/components/LayoutComponents/Header";
import { Footer } from "@/components/LayoutComponents/Footer";

export const metadata: Metadata = {
  title: "User Profile",
  description: "View and edit your user profile",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Header /> 
        <main className="max-w-7xl mx-auto p-6 space-y-20">
          {children}
	    </main>
	    <Footer />
      </body>
    </html>
  );
}