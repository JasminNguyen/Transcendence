"use client";

import FriendsFinder from "./FriendsFinder";
import UserTable from "./UserTable";

export default function UserBrowserView() {
  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-gray-800">Find friends and add them to your list</h1>
      <p className="text-gray-600">This page is under construction. Please check back later.</p>
      <FriendsFinder searchTerm="" onSearchChange={() => {}} />
      <UserTable />
    </div>
  );
}
