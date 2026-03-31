import InputForm from "./InputForm";
import { FormCardWrapper } from "@/components/layout-components/FormCardWrapper";
import { BackButton } from "@/components/reusable-components/BackButton";

export function WrappedInputForm() {
  return (
    <FormCardWrapper
      title="Recipe Input"
      description="Paste your recipe text below to extract ingredients and instructions."
      wide
    >
      <InputForm />
      <div className="mt-4">
        <BackButton href="/userDashboard" />
      </div>
    </FormCardWrapper>
  );
}
