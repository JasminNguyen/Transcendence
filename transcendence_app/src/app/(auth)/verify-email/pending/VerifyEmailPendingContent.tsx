"use client";
import { useState } from "react";
import Link from "next/link";

interface Props {
  email?: string;
}

export function VerifyEmailPendingContent({ email }: Props) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleResend() {
    if (!email) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/verify-email/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
      <section className="w-full rounded-2xl border border-blue-100 bg-blue-300 p-8 shadow-xl shadow-slate-200/70 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Check your inbox</h1>
        <p className="mt-4 text-sm text-slate-700">
          We sent a verification link to {email ? <strong>{email}</strong> : "your e-mail address"}.
          Click the link in the e-mail to activate your account.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          The link expires in <strong>24 hours</strong>.
        </p>

        {email && (
          <div className="mt-6">
            {status === "sent" && (
              <p className="text-sm text-green-700">A new verification link has been sent!</p>
            )}
            {status === "error" && (
              <p className="text-sm text-red-700">Something went wrong. Please try again.</p>
            )}
            <button
              onClick={handleResend}
              disabled={status === "sending" || status === "sent"}
              className="mt-2 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:opacity-50"
            >
              {status === "sending" ? "Sending…" : "Resend verification e-mail"}
            </button>
          </div>
        )}

        <p className="mt-6 text-sm text-slate-600">
          Already verified?{" "}
          <Link href="/login" className="font-medium underline">
            Log in
          </Link>
        </p>
      </section>
    </div>
  );
}
