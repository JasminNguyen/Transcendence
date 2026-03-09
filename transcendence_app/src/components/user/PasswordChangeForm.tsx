import React, { useState } from "react";

export default function PasswordChangeForm({ currentPassword, newPassword, confirmPassword, setCurrentPassword, setNewPassword, setConfirmPassword }: { currentPassword: string; newPassword: string; confirmPassword: string; setCurrentPassword: (value: string) => void; setNewPassword: (value: string) => void; setConfirmPassword: (value: string) => void }) {
    
      async function handleChangePassword(e: React.FormEvent<HTMLFormElement>){
        e.preventDefault();
        const res = await fetch("/api/passwordChange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword, 
          }),
        });
        if(!res.ok){
           alert("Error changing password: " + (await res.json()).error);
        }
        else
        {      
          alert("Password changed successfully");
        }
        
      }
  return (
    <form onSubmit={handleChangePassword} className="w-full max-w-xl space-y-3">
      <input
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
    placeholder="Current password"
    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
    required
    />
    <input
    type="password"
    value={newPassword}
    onChange={(e) => setNewPassword(e.target.value)}
    placeholder="New password"
    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
    required
    />
    <input
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="Confirm new password"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
        required
    />
    <button
        className="border rounded-xl border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 transition hover:bg-slate-50"
        type="submit"
    >
        Change Password
    </button>
    </form>);

}
