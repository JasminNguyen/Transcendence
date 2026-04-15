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
    <label className="inline-flex w-80 cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <input
        type="checkbox"
        checked={enabled}
        onChange={handleChange} //change the state when the checkbox is toggled -> start the process of enabling/disabling 2FA
        className="peer sr-only"
      />
      <div
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors peer-focus:ring-2 peer-focus:ring-slate-300 peer-focus:ring-offset-2 ${
          enabled ? "bg-slate-800" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-[2px] left-[2px] block h-4 w-4 rounded-full bg-white transition-transform ${
            enabled ? "translate-x-4" : "translate-x-0"
          }`}
        ></span>
      </div>
      <div className="ms-2.5 select-none">
        <p className="mb-1 text-sm font-medium text-slate-800">Enable Two Factor Authentication</p>
        <p className="text-sm font-normal text-slate-600">
          Use any 2FA app that supports TOTP protocol.
        </p>
      </div>
    </label>
  );
}
