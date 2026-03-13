"use client";
import { useRouter } from "next/navigation";
import { Field } from "../../../components/reusable-components/Field";
import { Button } from "../../../components/reusable-components/Button";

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
      <Field label="Username or Email" id="username_email" placeholder="you@example.com" required />

      <Field
        label="Password"
        id="password"
        type="password"
        placeholder="Enter your password"
        required
      />

      <Button type="submit" fullWidth>
        Login
      </Button>
    </form>
  );
}
