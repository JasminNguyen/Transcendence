import { HeaderLandingPage } from "../../components/layoutComponents/Header";
import { Footer } from "../../components/layoutComponents/Footer";

import  { WrappedSignUpForm }  from "./WrappedSignUpForm";
import Link from "next/link";
/**
 * @brief Registration page that renders the sign-up form.
 * @returns JSX.Element
 */
export default function RegistrationPage() {
  return (
<<<<<<< HEAD
	<>
	  <HeaderLandingPage />
    	  <main className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
            <WrappedSignUpForm />
          </main>
          <Footer />
        </>
=======
    <main className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
   	<WrappedSignUpForm /> 
    </main>
>>>>>>> origin/main
  );
}
