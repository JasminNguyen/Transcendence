"use client";
import { Field } from "../../../components/reusable-components/Field";
import { useRouter } from "next/navigation";

export default function SignUpForm() {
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
      const data = await res.json();
      const email = encodeURIComponent(data.email ?? "");
      form.reset();
      router.push(`/verifyEmail/pending?email=${email}`);
    } else {
      alert("Error submitting form: " + (await res.json()).error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      <Field label="Full name" id="name" placeholder="Jane Doe" required />

      <Field label="Email" id="email" type="email" placeholder="you@example.com" required />

      <Field label="Username" id="username" placeholder="janedoe" required />

      <Field
        label="Password"
        id="password"
        type="password"
        placeholder="Enter your password"
        minLength={6}
        required
      />

      <button
        type="submit"
        className="w-full rounded-xl bg-blue-200 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
      >
        Sign up
      </button>
    </form>
  );
}
