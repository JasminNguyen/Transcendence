"use client";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    try {
      const response = await fetch("/api/logout", { method: "POST" });

      if (!response.ok) {
        console.error("Logout failed with status:", response.status);
        return;
      }

      router.push("/login");
    } catch (error) {
      console.error("Logout request failed:", error);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center rounded-xl bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-900 shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:bg-blue-200 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2"
    >
      Logout
    </button>
  );
}
