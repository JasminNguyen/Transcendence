import Link from "next/link";
import { WrappedLogInForm } from "./WrappedLogInForm"
import { HeaderLandingPage } from "../../components/layoutComponents/Header";
import { Footer } from "../../components/layoutComponents/Footer";


export default function LoginPage() {
    return (
	<>
          <HeaderLandingPage />
          <main className="min-h-screen bg-slate-100 px-4 py-10 sm:px-6 lg:px-8">
	    <WrappedLogInForm />
          </main>
	  <Footer />
        </>
      );
}
