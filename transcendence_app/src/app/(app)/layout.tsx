import { StandardLayout } from "@/components/layout-components/StandardLayout";
import OnlineStatusHeartbeat from "@/components/user/OnlineStatusHeartbeat";
import React from "react";

// Authenticated pages depend on request cookies/session state and DB access.
export const dynamic = "force-dynamic";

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
  return (
    <StandardLayout>
      <OnlineStatusHeartbeat />
      {children}
    </StandardLayout>
  );
}
