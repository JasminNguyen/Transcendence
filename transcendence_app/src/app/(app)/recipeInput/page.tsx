import { WrappedInputForm } from "./WrappedInputForm";
import checkUserLoggedIn from "@/lib/authCookie";

export default async function RegistrationPage() {
  await checkUserLoggedIn();
  return <WrappedInputForm />;
}
