import SignUpForm from "./SignUpForm";
import Link from "next/link";
import { FormCardWrapper } from "@/components/layout-components/FormCardWrapper";

export function WrappedSignUpForm() {
  return (
    <FormCardWrapper
      title="Create account"
      description="Fill in your details to register for RecipeApp."
    >
      <SignUpForm />
      <p className="mt-2 text-center text-base text-slate-600">
        Already have an account? Log in{" "}
        <Link href="../login" className="font-medium underline">
          {" "}
          here{" "}
        </Link>
      </p>
    </FormCardWrapper>
  );
}
