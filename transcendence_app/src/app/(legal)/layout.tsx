import { StandardLayout } from "@/components/layout-components/StandardLayout";
import React from "react";

/**
 * Legal Layout - Layout for legal (privacy policy, terms of service) pages
 * Uses StandardLayout wrapper with header and footer
 */
export default function LegalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <StandardLayout>{children}</StandardLayout>;
}
