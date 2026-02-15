import { PrivateDataReq, PrivateDataOpt, UserPreferences } from "@/components/LandingPageSections/ProfileData"
import { SignInSection, LogInSection } from "@/components/LandingPageSections/SignInSection"

export default async function UserProfile() {
    const recipes = await getRecipes(); // Fetch Users data from the backend (replace with your actual API call)
    return (
    <>
      <BenefitSection /> // Personal Data

      <SignInSection /> // Personal Data optional

      <LogInSection /> // Preferences

    </>
  );
}