import { AddRecipeForm } from "./AddRecipeForm";
import Link from "next/link";

export function WrappedAddRecipeForm()
{
	return (
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
         <section className="w-full rounded-2xl border border-blue-100 bg-blue-300 p-8 shadow-xl shadow-slate-200/70">
           <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Create new recipe
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Paste your recipe in the form below and click "Submit". We will process it and display the draft for you to review and edit before finalizing.
          </p>
          <AddRecipeForm />
        </section>
      </div>);
}

