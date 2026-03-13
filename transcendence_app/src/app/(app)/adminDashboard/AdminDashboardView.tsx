"use client";

import { useState } from "react";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  username: string;
  role: "USER" | "ADMIN";
  country: string | null;
  city: string | null;
  createdAt: string;
};

type Props = {
  initialUsers: AdminUser[];
  currentAdminId: string;
};

/**
 * Admin dashboard client component.
 *
 * Displays all registered users with role badges and allows the admin to:
 * - Promote a regular user to ADMIN
 * - Demote an ADMIN to USER
 * - Delete a user account
 *
 * Calls are made to the admin API routes and local state is updated
 * on success so the page reflects changes without a full reload.
 */
export default function AdminDashboardView({ initialUsers, currentAdminId }: Props) {
  const [users, setUsers] = useState<AdminUser[]>(initialUsers);
  const [error, setError] = useState<string | null>(null);

  const handleRoleChange = async (userId: string, newRole: "USER" | "ADMIN") => {
    setError(null);
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });

    if (!res.ok) {
      const body = (await res.json()) as { error?: string };
      setError(body.error ?? "Could not update role");
      return;
    }

    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
  };

  const handleDelete = async (userId: string) => {
    setError(null);
    const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });

    if (!res.ok) {
      const body = (await res.json()) as { error?: string };
      setError(body.error ?? "Could not delete user");
      return;
    }

    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-extrabold text-slate-900">Admin Dashboard</h1>
        <p className="text-slate-600">Manage user accounts and roles.</p>
      </div>

      {error && <div className="rounded-lg bg-red-100 px-4 py-3 text-red-700 text-sm">{error}</div>}

      <div className="overflow-x-auto rounded-2xl shadow">
        <table className="min-w-full bg-white text-sm">
          <thead className="bg-slate-100 text-slate-700 uppercase text-xs tracking-wider">
            <tr>
              <th className="px-6 py-3 text-left">Username</th>
              <th className="px-6 py-3 text-left">Name</th>
              <th className="px-6 py-3 text-left">Email</th>
              <th className="px-6 py-3 text-left">Location</th>
              <th className="px-6 py-3 text-left">Joined</th>
              <th className="px-6 py-3 text-left">Role</th>
              <th className="px-6 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-900">{user.username}</td>
                <td className="px-6 py-4 text-slate-700">{user.name}</td>
                <td className="px-6 py-4 text-slate-700">{user.email}</td>
                <td className="px-6 py-4 text-slate-500">
                  {[user.city, user.country].filter(Boolean).join(", ") || "—"}
                </td>
                <td className="px-6 py-4 text-slate-500">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                      user.role === "ADMIN"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 space-x-2 whitespace-nowrap">
                  {user.id !== currentAdminId && (
                    <>
                      {user.role === "USER" ? (
                        <button
                          type="button"
                          onClick={() => handleRoleChange(user.id, "ADMIN")}
                          className="rounded-lg bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700 hover:bg-purple-200 transition-colors"
                        >
                          Make Admin
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRoleChange(user.id, "USER")}
                          className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors"
                        >
                          Revoke Admin
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(user.id)}
                        className="rounded-lg bg-red-100 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-200 transition-colors"
                      >
                        Delete
                      </button>
                    </>
                  )}
                  {user.id === currentAdminId && (
                    <span className="text-xs text-slate-400 italic">You</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
