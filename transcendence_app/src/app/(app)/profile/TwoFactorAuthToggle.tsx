"use client";
import { useState } from "react";
import { useRouter } from "next/navigation"; //react hook that lets me change pages
import { logger } from "@/lib/logger";

/**
 * brief - renders a toggle switch that allows the user to enable or disable Two Factor Authentication (2FA) for their account. When the toggle is switched on, the user is redirected to the 2FA setup page. When the toggle is switched off, a request is sent to the backend API route to disable 2FA for the user's account. The component also handles error cases and displays appropriate alerts if the API request fails.
 * @param - an object containing a boolean property "twoFactorEnabled" that indicates whether 2FA is currently enabled for the user's account. This prop is used to set the initial state of the toggle switch when the component is rendered.
 * @returns - a React component that renders a toggle switch for enabling/disabling Two Factor Authentication and handles the associated logic for redirecting to the setup page or sending a request to disable 2FA based on the user's interaction with the toggle switch.
 */
export default function TwoFactorAuthToggle({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const [enabled, setEnabled] = useState(twoFactorEnabled); // default is disabled
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEnabled(e.target.checked);
    if (e.target.checked == true) //if we enable, then redirect to 2FA page
    {
      router.push("/2FA");
    } else //if we disable, then we can just update the state and show an alert
    {
      async function handleDisable2FA() {
        try {
          const res = await fetch("/api/2FA/disable", {
            method: "POST",
          });
          if (!res.ok) {
            alert("Failed to disable Two Factor Authentication. Please try again.");
            setEnabled(true);
            return;
          }
        } catch (error) {
          logger.error("Error disabling 2FA:", error);
          alert("An error occurred while disabling Two Factor Authentication. Please try again.");
          setEnabled(true);
          return;
        }
      }
      handleDisable2FA();
    }
  };

  return (
    <label className="inline-flex w-full max-w-sm cursor-pointer items-center gap-4 rounded-2xl border border-blue-200 bg-white px-5 py-4 shadow-md transition hover:shadow-lg">
      <input type="checkbox" checked={enabled} onChange={handleChange} className="peer sr-only" />
      {/* pill toggle */}
      <div
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-pink-400 peer-focus-visible:ring-offset-2 ${
          enabled ? "bg-green-200" : "bg-pink-100"
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] block h-[22px] w-[22px] rounded-full shadow transition-transform duration-300 ${
            enabled ? "translate-x-5 bg-green-600" : "translate-x-0 bg-pink-600"
          }`}
        />
      </div>

      {/* text */}
      <div className="select-none">
        <p className={`"text-xl font-semibold ${enabled ? "text-green-600" : "text-pink-600"}`}>
          Two-Factor Authentication
        </p>
      </div>
    </label>
  );
}
