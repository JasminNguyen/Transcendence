import InputForm from "./InputForm";
import Link from "next/link";

export function WrappedInputForm() {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] w-full items-center justify-center">
      <section className="w-full rounded-2xl border border-blue-100 bg-blue-300 p-8 shadow-xl shadow-slate-200/70">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Recipe Input</h1>
        <p className="mt-2 text-sm text-slate-600">
          Paste your recipe text below to extract ingredients and instructions.
        </p>
        <InputForm />
      </section>
    </div>
  );
}
