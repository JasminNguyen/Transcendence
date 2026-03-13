import LogInForm from "./LogInForm";
import Link from "next/link";

interface Props {
  verified?: boolean;
}

export function WrappedLogInForm({ verified }: Props) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
      <section className="w-full rounded-2xl border border-blue-100 bg-blue-300 p-8 shadow-xl shadow-slate-200/70">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Login</h1>
        {verified && (
          <p className="mt-2 rounded-lg bg-green-100 px-4 py-2 text-sm text-green-800">
            Your e-mail address has been verified. You can now log in.
          </p>
        )}
        <p className="mt-2 text-sm text-slate-600">Fill in your details to access RecipeApp.</p>
        <LogInForm />
        <p className="mt-2 text-center text-base text-slate-600">
          Don&apos;t have an account? Register{" "}
          <Link href="/registration" className="font-medium underline">
            {" "}
            here{" "}
          </Link>
        </p>
      </section>
    </div>
  );
}
