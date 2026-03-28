"use client";

/**
 * Client view container for the user-browser page.
 * It composes search state, search input, and the user table into the rendered page UI.
 */

// import FriendSearchInput from "./FriendsSearchInput";
import FriendsTable from "./FriendsTable";
// import { useUserSearchState } from "./useFriendsSearch";

/**
 * Renders the friends browser UI and connects it to friends-search state.
 * The `useUserSearchState` hook is a React custom hook (built on useState).
 * Next.js provides the page structure, while this state logic is React behavior.
 * `const { searchTerm, setSearchTerm } = ...` uses object destructuring to
 * extract named values from the hook return object into local variables.
 * Because hooks run on the client in the App Router, this file uses "use client".
 */
export default function FriendsBrowserView({ userId }: { userId: string }) {
  // const { searchTerm, setSearchTerm, userWhere } = useUserSearchState();

  return (
    <div className="min-h-screen bg-green-100 px-4 py-10 sm:px-6 lg:px-8 space-y-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-gray-800">Manage your recipe-sharing network</h1>
      {/* <FriendsSearchInput searchTerm={searchTerm} onSearchChange={setSearchTerm} /> */}
      <p className="text-gray-600">A list of your friends</p>
      <FriendsTable
        selectedFields={["id", "username", "email"]}
        // userWhere={userWhere}
        userId={userId}
      />
      <p className="text-gray-600">A list of incoming friend requests</p>
      <FriendsTable
        selectedFields={["id", "username", "email"]}
        // userWhere={userWhere}
        userId={userId}
      />
      <p className="text-gray-600">A list of your friend requests</p>
      <FriendsTable
        selectedFields={["id", "username", "email"]}
        // userWhere={userWhere}
        userId={userId}
      />
    </div>
  );
}
