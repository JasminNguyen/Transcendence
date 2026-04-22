"use client";

import Image from "next/image";
import { poppins } from "@/styles/poppins";
import { Button, ButtonLink } from "@/components/reusable-components/Button";

interface ErrorPageProps {
  code: number;
  title: string;
  description?: string;
  reset?: () => void;
}

/**
 * Full-page error display used by both `not-found.tsx` (404) and `error.tsx` (500).
 *
 * @param code - HTTP status code shown prominently on the page.
 * @param title - Short error title displayed below the code.
 * @param description - Optional explanatory sentence shown below the title.
 * @param reset - When provided, renders a "Try again" button that calls this callback (error boundary reset).
 */
export function ErrorPage({ code, title, description, reset }: ErrorPageProps) {
  return (
    <main
      className={`${poppins.className} flex min-h-screen items-center justify-center bg-orange-50 px-4`}
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-12 text-center shadow-xl shadow-slate-200/70">
        {/* Image placeholder — replace with custom illustration */}
        <Image src="/error.png" alt="Bo Bun Bear" width={500} height={500} className="mx-auto" />

        <p className="mt-6 text-8xl font-bold text-orange-400">{code}</p>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>

        {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}

        <div className="mt-8 flex flex-col items-center gap-3">
          {reset && (
            <Button variant="surface" size="lg" fullWidth onClick={reset}>
              Try again
            </Button>
          )}
          <ButtonLink href="/" variant="primary" size="lg" fullWidth>
            Back to home
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
