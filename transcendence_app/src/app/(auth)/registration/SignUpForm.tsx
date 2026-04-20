"use client";
import { Field } from "../../../components/reusable-components/Field";
import { useRouter } from "next/navigation";
import { Button } from "../../../components/reusable-components/Button";
import { userFieldClientRules } from "@/lib/userFieldClientRules";

/**
 * Signup form for creating a new user account.
 *
 * The form uses shared client-side rules for quick browser feedback. The API
 * still validates the same fields server-side before creating the user.
 */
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
      router.push(`/verify-email/pending?email=${email}`);
    } else {
      alert("Error submitting form: " + (await res.json()).error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      <Field label="Full name" id="name" placeholder="Jane Doe" {...userFieldClientRules.name} />

      <Field
        label="Email"
        id="email"
        type="email"
        placeholder="you@example.com"
        {...userFieldClientRules.email}
      />

      <Field
        label="Username"
        id="username"
        placeholder="janedoe"
        {...userFieldClientRules.username}
      />

      <Field
        label="Password"
        id="password"
        type="password"
        placeholder="Enter your password"
        minLength={6}
        required
      />

      <Button type="submit" fullWidth>
        Sign up
      </Button>
    </form>
  );
}
