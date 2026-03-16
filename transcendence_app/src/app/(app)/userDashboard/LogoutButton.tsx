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
      onClick={handleLogout}
      className="rounded-lg bg-green-200 px-6 py-3 font-medium text-gray-700
      transition-all duration-300 hover:scale-105 hover:-translate-y-0.5 hover:bg-green-300
      active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
      focus-visible:outline-green-500"
    >
      Logout
    </button>
  );
}
