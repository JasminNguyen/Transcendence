import { checkUserIsAdmin } from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";
import AdminDashboardView from "./AdminDashboardView";

/**
 * Admin Dashboard page.
 *
 * Only accessible to users with the ADMIN role.
 * Non-authenticated users are redirected to /login.
 * Authenticated non-admin users are redirected to /userDashboard.
 */
export default async function AdminDashboard() {
  const admin = await checkUserIsAdmin();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      role: true,
      country: true,
      city: true,
      createdAt: true,
    },
  });

  const serialisedUsers = users.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }));

  return <AdminDashboardView initialUsers={serialisedUsers} currentAdminId={admin.id} />;
}
