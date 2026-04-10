import { WrappedLogInForm } from "./WrappedLogInForm";

interface Props {
  searchParams: Promise<{ verified?: string }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const { verified } = await searchParams;
  return <WrappedLogInForm verified={verified === "true"} />;
}
