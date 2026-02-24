import { StandardLayout } from "@/components/layout-components/StandardLayout";
import React from "react";

/**
 * Public Layout - Layout for public (marketing) pages
 * Uses StandardLayout wrapper with header and footer
 */
export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <StandardLayout>{children}</StandardLayout>;
}
