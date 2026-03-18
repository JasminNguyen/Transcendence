"use client";
import { useRouter } from "next/navigation";
import { AppButton } from "@/components/reusable-components/AppButton";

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
    <AppButton type="button" onClick={handleLogout}>
      Logout
    </AppButton>
  );
}
