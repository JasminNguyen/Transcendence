import LogInForm from "./LogInForm";
import Link from "next/link";
import { FormCardWrapper } from "@/components/layout-components/FormCardWrapper";

interface Props {
  verified?: boolean;
}

export function WrappedLogInForm({ verified }: Props) {
  return (
    <FormCardWrapper title="Login" description="Fill in your details to access RecipeApp.">
      <LogInForm />
      <p className="mt-2 text-center text-base text-slate-600">
        Don't have an account? Register{" "}
        <Link href="/registration" className="font-medium underline">
          {" "}
          here{" "}
        </Link>
      </p>
    </FormCardWrapper>
  );
}
