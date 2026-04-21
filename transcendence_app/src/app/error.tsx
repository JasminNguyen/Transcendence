"use client";

import { ErrorPage } from "@/components/reusable-components/ErrorPage";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorPage
      code={500}
      title="Something went wrong"
      description="An unexpected error occurred. You can try again or go back to the home page."
      reset={reset}
    />
  );
}
