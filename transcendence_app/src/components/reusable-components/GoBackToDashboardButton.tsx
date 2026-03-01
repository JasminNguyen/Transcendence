"use client"
import { useRouter } from "next/navigation"

export default function GoBackToDashboardButton() {
    const router = useRouter();
    
    function goBackToDashboard() {
        router.push("/userDashboard");
    } 

    return (
        <button
          className="fixed top-4 left-4 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm hover:bg-slate-50"
          onClick={goBackToDashboard}>
          Go back to Dashboard
        </button>
    );
}   