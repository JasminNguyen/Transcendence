import { VerifyEmailPendingContent } from "./VerifyEmailPendingContent";

interface Props {
  searchParams: Promise<{ email?: string }>;
}

/**
 * Server page for pending email verification.
 * Reads the optional email query param and forwards it to the pending content view.
 */
export default async function VerifyEmailPendingPage({ searchParams }: Props) {
  const { email } = await searchParams;
  return <VerifyEmailPendingContent email={email} />;
}
