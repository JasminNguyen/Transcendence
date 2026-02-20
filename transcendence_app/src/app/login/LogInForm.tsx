"use client"
import { useRouter } from "next/navigation"; //react hook that lets me change pages
import { Field } from "../../components/ReusableComponents/Field"; // adjust path


export default function LoginForm() {

  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const saveCurrentTarget = e.currentTarget;
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username_email: formData.get("username_email"),
        password: formData.get("password"),
      }),
    });

    if (res.ok) {
      alert("Login successful!");
      saveCurrentTarget.reset();
      router.push("/userDashboard");
    } else {
      alert("Error logging in: " + (await res.json()).error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      <Field
        label="Username or Email"
        id="username_email"
        placeholder="you@example.com"
        required
      />

      <Field
        label="Password"
        id="password"
        type="password"
        placeholder="Enter your password"
        required
      />

      <button
        type="submit"
        className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
      >
        Login
      </button>
    </form>
  );
}

