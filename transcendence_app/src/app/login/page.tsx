import Link from "next/link";
import SignInForm from "./SignInForm";

export default function LoginPage() {
    return (
        <main className="min-h-screen bg-slate-100 px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
            <section className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Login
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Fill in your details to access RecipeApp.
              </p>
              <SignInForm />
              <p className="mt-2 text-center text-base text-slate-600">
                Don't have an account? Register <Link href="/registration" className="font-medium underline"> here </Link>
              </p>
            </section>
          </div>
        </main>
      );
}