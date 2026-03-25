import InputForm from "./InputForm";
import { FormCardWrapper } from "@/components/layout-components/FormCardWrapper";

export function WrappedInputForm() {
  return (
    <FormCardWrapper
      title="Recipe Input"
      description="Paste your recipe text below to extract ingredients and instructions."
      wide
    >
      <InputForm />
    </FormCardWrapper>
  );
}
