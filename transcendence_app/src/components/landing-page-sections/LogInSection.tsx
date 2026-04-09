import { ButtonLink, type ButtonSize, type ButtonVariant } from "../reusable-components/Button";

type SectionStyle = {
  colorBackground?: string;
  colorTitle?: string;
  textTitle?: string;
  textDescription?: string;
  buttonVariant?: ButtonVariant;
  buttonSize?: ButtonSize;
  textButton?: string;
};

export function LogInSection({
  colorBackground = "bg-orange-100",
  colorTitle = "text-pink-300",
  textTitle = "Already member ?",
  textDescription = "",
  buttonVariant = "success",
  buttonSize = "lg",
  textButton = "Log in",
}: SectionStyle) {
  return (
    <section id="login" className={`text-center rounded-xl p-10 ${colorBackground}`}>
      <h2
        className={`text-3xl font-bold mb-4 ${colorTitle} transition-transform duration-300 hover:scale-105 hover:-rotate-1`}
      >
        {textTitle}
      </h2>

      <p className="mb-6 text-gray-700">{textDescription}</p>
      <ButtonLink
        href="/login"
        variant={buttonVariant}
        size={buttonSize}
        className="hover:-translate-y-0.5"
      >
        {textButton}
      </ButtonLink>
    </section>
  );
}
