import { MinimalLayout } from "@/components/layout-components/MinimalLayout";
import React from "react";

/**
 * Auth Layout - Layout for authentication pages (login, registration)
 * Uses MinimalLayout wrapper with centered content
 */
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <MinimalLayout>{children}</MinimalLayout>;
}
