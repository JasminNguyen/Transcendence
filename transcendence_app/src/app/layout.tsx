import "./globals.css"
//import { Header } from "../components/LayoutComponents/Header"
//import { Footer } from "../components/LayoutComponents/Footer"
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
      <body className="antialiased">
          {children}
      </body>
    </html>
  );
}
