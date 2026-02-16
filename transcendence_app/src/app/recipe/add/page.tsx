import { WrappedSignUpForm } from "../../components/AddRecipeComponents/WrappedAddRecipeForm";
import { HeaderLandingPage } from "../../components/LayoutComponents/Header";
import { Footer } from "../../components/LayoutComponents/Footer";
import { ShowUsers } from "../../components/RegistrationComponents/ShowUsers"

/**
 * @brief Registration page that renders the sign-up form.
 * @returns JSX.Element
 */
export default function AddRecipe() {
  return (
	<>
	  <HeaderLandingPage />
    	  <main className="min-h-screen bg-blue-100 px-4 py-10 sm:px-6 lg:px-8">
            <WrappedAddRecipeForm />

	    {/*fast checking*/}
	    <ShowUsers />
          </main>
          <Footer />
        </>
  );
}
