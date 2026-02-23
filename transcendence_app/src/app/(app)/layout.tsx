import { StandardLayout } from "@/components/layout-components/StandardLayout";
import React from "react";

/**
 * App Layout - Layout for authenticated user pages
 * Uses StandardLayout wrapper with header and footer
 * All pages in this route group require authentication
 */
export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <StandardLayout>{children}</StandardLayout>;
}
