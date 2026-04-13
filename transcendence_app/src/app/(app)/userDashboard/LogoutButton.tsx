"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/reusable-components/Button";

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
    <Button onClick={handleLogout} size="lg">
      Logout
    </Button>
  );
}
