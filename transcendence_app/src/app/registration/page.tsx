import { WrappedSignUpForm } from "../../components/RegistrationComponents/WrappedSignUpForm";
import { HeaderLandingPage } from "../../components/LayoutComponents/Header";
import { Footer } from "../../components/LayoutComponents/Footer";
import { ShowUsers } from "../../components/RegistrationComponents/ShowUsers"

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
