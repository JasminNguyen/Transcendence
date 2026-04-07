"use client";

import { useEffect } from "react";
import { HEARTBEAT_INTERVAL_MS } from "@/lib/onlineStatus";

/**
 * Sends periodic signals to the server to indicate that the user is online. The heartbeat is only active when the page is visible and focused, and it stops when the user navigates away from the page.
 */
export default function OnlineStatusHeartbeat() {
  useEffect(() => {
    let isStillActive = true; // means that the component is still active and we can continue sending heartbeats. This is necessary to prevent attempts to update state or send requests after the component has been unmounted, which could lead to memory leaks or errors.

    async function ping() {
      if (!isStillActive || document.visibilityState !== "visible") {
        return;
      }

      try {
        await fetch("/api/onlineStatus/setLastSeen", {
          method: "POST",
          credentials: "include",
          keepalive: true,
        });
      } catch {
        // Presence updates are best-effort. Temporary failures can be ignored.
      }
    }

    function handleVisibilityChange() {
      // When the page becomes visible again, send an immediate ping to update the last seen time.
      if (document.visibilityState === "visible") {
        void ping();
      }
    }

    function handleWindowFocus() {
      // When the window regains focus, send an immediate ping to update the last seen time.
      void ping();
    }

    void ping();
    const intervalId = window.setInterval(() => {
      // Send periodic pings to keep the user's online status updated. The server will consider the user offline if it hasn't received a ping within a certain timeout period.
      void ping();
    }, HEARTBEAT_INTERVAL_MS);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      isStillActive = false;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

  return null;
}
