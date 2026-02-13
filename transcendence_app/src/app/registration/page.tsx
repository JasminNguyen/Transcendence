import SignUpForm  from "./SignUpForm";
import Link from "next/link";
import login from "../login/page";
/**
 * @brief Registration page that renders the sign-up form.
 * @returns JSX.Element
 */
export default function RegistrationPage() {
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
        <section className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Create account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Fill in your details to register for RecipeApp.
          </p>
          <SignUpForm />
          <p className="mt-2 text-center text-base text-slate-600">
            Already have an account? Log in <Link href="../login" className="font-medium underline"> here </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
