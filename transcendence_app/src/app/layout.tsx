import "./globals.css"
import { Header } from "../components/LayoutComponents/Header"
import { Footer } from "../components/LayoutComponents/Footer"
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "AI Recipe Generator",
  description: "Generate, customize, and store smart recipes powered by AI. Get personalized meals based on your goals and preferences.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Header textTitle="Welcome !" /> 
        <main className="max-w-7xl mx-auto p-6 space-y-20">
          {children}
	    </main>
	    <Footer />
      </body>
    </html>
  );
}
