"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

const appButtonBaseClassName =
  "inline-flex items-center justify-center rounded-xl bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-900 shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:bg-blue-200 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2";

type AppButtonSharedProps = {
  children: ReactNode;
  className?: string;
};

type AppButtonAsLinkProps = AppButtonSharedProps & {
  href: string;
};

type AppButtonAsButtonProps = AppButtonSharedProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

export type AppButtonProps = AppButtonAsLinkProps | AppButtonAsButtonProps;

export function AppButton(props: AppButtonProps) {
  const className = props.className
    ? `${appButtonBaseClassName} ${props.className}`
    : appButtonBaseClassName;

  if ("href" in props && typeof props.href === "string") {
    const { href, children } = props;
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  // Only destructure 'type' for AppButtonAsButtonProps
  const { children, type = "button", ...buttonProps } = props as AppButtonAsButtonProps;
  return (
    <button type={type} {...buttonProps} className={className}>
      {children}
    </button>
  );
}
