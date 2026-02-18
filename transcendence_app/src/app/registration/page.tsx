import { WrappedSignUpForm } from "../../components/registrationComponents/WrappedSignUpForm";
import { HeaderLandingPage } from "../../components/layoutComponents/Header";
import { Footer } from "../../components/layoutComponents/Footer";
import { ShowUsers } from "../../components/registrationComponents/ShowUsers"

/**
 * @brief Registration page that renders the sign-up form.
 * @returns JSX.Element
 */
export default function RegistrationPage() {
  return (
	<>
	  <HeaderLandingPage />
    	  <main className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
            <WrappedSignUpForm />
		
	    {/*fast checking*/}
	    <ShowUsers />
          </main>
          <Footer />
        </>
  );
}
