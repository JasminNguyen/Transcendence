"use client";
import { useRouter } from "next/navigation";
import { Field } from "../../../components/reusable-components/Field";
import { Button } from "../../../components/reusable-components/Button";
import { useState } from "react";
import CodeInputForm from "../2FA/CodeInputForm";

export default function LoginForm() {
  const router = useRouter();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false); //state to track if 2FA is enabled for the user after login\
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
      saveCurrentTarget.reset();
      const data = await res.json(); // get the response data to check if 2FA is enabled
      if (data.tempSessionFor2FA) {
        // if 2FA is enabled, we alert the user and redirect to the 2FA code input form
        setTwoFactorEnabled(true);
      } else {
        router.push("/user-dashboard");
      }
    } else {
      alert("Error logging in: " + (await res.json()).error);
    }
  }

  if (twoFactorEnabled) {
    return (
      <div className="mt-10 flex justify-center">
        <CodeInputForm />
      </div>
    );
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
