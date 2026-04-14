import Link from "next/link";

const REASON_MESSAGES: Record<string, string> = {
  missing_token: "No verification token was provided.",
  invalid_token: "This verification link is invalid or has already been used.",
  expired_token: "This verification link has expired.",
};

interface Props {
  searchParams: Promise<{ reason?: string }>;
}

/**
 * Server page for email verification failures.
 * Resolves the reason query param and renders the corresponding user-facing error message.
 */
export default async function VerifyEmailErrorPage({ searchParams }: Props) {
  const { reason } = await searchParams;
  const message = (reason && REASON_MESSAGES[reason]) ?? "An unknown error occurred.";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
      <section className="w-full rounded-2xl border border-red-200 bg-red-100 p-8 shadow-xl shadow-slate-200/70 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Verification failed
        </h1>
        <p className="mt-4 text-sm text-slate-700">{message}</p>
        <p className="mt-6 text-sm text-slate-600">
          Request a new link on the{" "}
          <Link href="/verify-email/pending" className="font-medium underline">
            verification pending
          </Link>{" "}
          page, or{" "}
          <Link href="/registration" className="font-medium underline">
            register again
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
