import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

const baseClassName =
  "inline-flex items-center justify-center rounded-xl bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-900 shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:bg-blue-200 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2";

type SharedProps = {
  children: ReactNode;
  className?: string;
};

type LinkProps = SharedProps & {
  href: string;
};

type ButtonProps = SharedProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type AppButtonProps = LinkProps | ButtonProps;

export function AppButton(props: AppButtonProps) {
  const className = props.className ? `${baseClassName} ${props.className}` : baseClassName;

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={className}>
        {props.children}
      </Link>
    );
  }

  // Only destructure 'type' for ButtonProps
  const { children, type = "button", ...buttonProps } = props as ButtonProps;
  return (
    <button type={type} {...buttonProps} className={className}>
      {children}
    </button>
  );
}
