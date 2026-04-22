"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/reusable-components/Button";
import { logger } from "@/lib/logger";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    try {
      const response = await fetch("/api/logout", { method: "POST" });

      if (!response.ok) {
        logger.error("Logout failed with status:", response.status);
        return;
      }

      router.push("/");
    } catch (error) {
      logger.error("Logout request failed:", error);
    }
  }

  return (
    <Button onClick={handleLogout} size="lg">
      Logout
    </Button>
  );
}
