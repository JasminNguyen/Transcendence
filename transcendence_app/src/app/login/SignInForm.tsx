"use client"
import { useRouter } from "next/navigation"; //react hook that lets me change pages
import testUserDashBoard from "../testUserDashboard"

export default function SignInForm() {
    const router = useRouter();

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
      e.preventDefault();

      const formData = new FormData(e.currentTarget);
      
      const res = await fetch("/api/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username_email: formData.get("username_email"),
          password: formData.get("password"),
        }),
      });

      if (res.ok) {
        alert("Login successful");
        router.push("../testUserDashBoard");
        e.currentTarget.reset();
      } else {
        alert("Error submitting form: " + (await res.json()).error);
      }
    }

    return (
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        
        <div className="space-y-2">
          <label htmlFor="username_email" className="text-sm font-medium text-slate-700">
            Username or Email
          </label>
          <input
            id="username_email"
            name="username_email"
            type="username_email"
            placeholder="you@example.com"
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="password"
            className="text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="Enter your password"
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
        >
          Login
        </button>
      </form>
    );

}