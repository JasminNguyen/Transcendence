"use client";
import Head from "next/head";

import { BenefitSection } from "../components/benefitSection"
import { SignInSection } from "../components/signInSection"
import { RecipesSection } from "../components/recipesSection"

export default function Home() {
  
	return (
    <>
      <BenefitSection />

      <SignInSection />
      
      <RecipesSection />
    </>
  );
}

