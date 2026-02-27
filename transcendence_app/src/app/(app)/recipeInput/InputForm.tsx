"use client";
import { InputArea } from "../../../components/reusable-components/InputArea"
import { useRouter } from "next/navigation";


export default function InputForm() {
   const router = useRouter();

   async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
	e.preventDefault();

   const formData = new FormData(e.currentTarget);
   const form = e.currentTarget;
   const res = await fetch("/api/users", {
	  method: "POST",
	  headers: { "Content-Type": "application/json" },
	  body: JSON.stringify({
		name: formData.get("name"),
		email: formData.get("email"),
		username: formData.get("username"),
		password: formData.get("password"),
	  }),
	});

	if (res.ok) {
	  alert("Form submitted! Check table in database.");
	  form.reset();
	  router.push("/");
	} else {
	  alert("Error submitting form: " + (await res.json()).error);
	}
  }

  return (
  <form onSubmit={handleSubmit} className="mt-8 space-y-5">
	<InputArea
	  label="Raw Recipe Input"
	  id="rawText"
	  placeholder="Paste your recipe text here..."
	  required
	  as="textarea"
	  rows={6}
	  className="w-full min-h-48 rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 disabled:shadow-none"
	/>

	<button
	  type="submit"
	  className="w-full rounded-xl bg-blue-200 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
	>
	  Generate Draft Recipe
	</button>
  </form>
);
}
