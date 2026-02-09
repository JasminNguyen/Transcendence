import { SignUpForm } from "./SignUpForm";
/**
 * @brief Registration page that also renders the SignUpForm component.
 * @param none
 * @returns JSX.Element
 */
export default function RegistrationPage() {
  return (
    <main>
      <h1>Registration</h1>
      <SignUpForm/>
    </main>
  );
}
