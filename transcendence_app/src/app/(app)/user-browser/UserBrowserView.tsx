"use client";

/**
 * Client view container for the user-browser page.
 * It composes search state, search input, and the user table into the rendered page UI.
 */

import { BackButton } from "@/components/reusable-components/BackButton";
import Link from "next/link";
import UserSearchInput from "./UserSearchInput";
import UserTable from "./UserTable";
import { useUserSearchState } from "./useUserSearch";

/**
 * Renders the user browser UI and connects it to user-search state.
 * The `useUserSearchState` hook is a React custom hook (built on useState).
 * Next.js provides the page structure, while this state logic is React behavior.
 * `const { searchTerm, setSearchTerm } = ...` uses object destructuring to
 * extract named values from the hook return object into local variables.
 * Because hooks run on the client in the App Router, this file uses "use client".
 */
export default function UserBrowserView({ userId }: { userId: string }) {
  const { searchTerm, setSearchTerm, userWhere } = useUserSearchState();

  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <div className="w-full">
        <BackButton href="/user-dashboard" />
      </div>
      <h1 className="text-3xl font-bold text-gray-800">Find friends and add them to your list</h1>
      <p className="text-gray-600">
        Once you have sent a friend request to a user, you can manage your friend requests on the{" "}
        <Link href="/friend-browser" className="text-blue-700 underline hover:text-blue-900">
          Your Friends
        </Link>
        {" "}page.
      </p>
      <UserSearchInput searchTerm={searchTerm} onSearchChange={setSearchTerm} />
      <UserTable
        selectedFields={["id", "username", "country"]}
        userWhere={userWhere}
        userId={userId}
      />
      <div className="w-full">
        <BackButton href="/user-dashboard" />
      </div>
    </div>
  );
}
