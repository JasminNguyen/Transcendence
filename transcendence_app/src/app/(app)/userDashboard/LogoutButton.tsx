"use client"
import { useRouter } from "next/navigation";//react hook that lets me change pages

export default function LogoutButton() {
    const router = useRouter();
    async function handleLogout() {
        try {
           const response = await fetch("/api/logout", { method: "POST" }); //call the logout API route to delete the session cookie and invalidate the session in the database
           if (!response.ok) {
             console.error("Logout failed with status:", response.status);
             return;
           }
           router.push("/login"); //redirect to login page after successful logout
         } catch (error) {
           console.error("Logout request failed:", error);
         }
    }
return (
  <button
    onClick={handleLogout}
    className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-white 
    transition-transform duration-300 hover:scale-105 hover:shadow
    hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
  >
    Logout
  </button>
);
}
