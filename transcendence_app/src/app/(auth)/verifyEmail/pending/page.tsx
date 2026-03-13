import { VerifyEmailPendingContent } from "./VerifyEmailPendingContent";

interface Props {
  searchParams: Promise<{ email?: string }>;
}

export default async function VerifyEmailPendingPage({ searchParams }: Props) {
  const { email } = await searchParams;
  return <VerifyEmailPendingContent email={email} />;
}
