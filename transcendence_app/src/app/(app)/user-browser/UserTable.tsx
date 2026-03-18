/**
 * User list table section for the user-browser page.
 * It renders the tabular user content and action controls shown below the search area.
 */
import { Button } from "@/components/reusable-components/Button";
import { WhereCondition } from "@/lib/recipes/client_side/useRecipes";
import { useFriendsFinderState } from "./useFriendsFinder";
import type { User } from "@prisma/client";

interface UserTableProps<K extends keyof User> {
  fields: K[];
  where: Record<string, WhereCondition> | undefined;
};

export default function UserTable<K extends keyof User>({ fields, where }: UserTableProps<K>) {
  fields; // This is just to avoid the "declared but not used" error for now, since the table is static.
  where
  const {
    users,
    total = 0,
    loading,
    error,
  } = useFriendsFinderState<K>({ fields, where });

  return (
    <div className="w-full max-w-4xl bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold mb-4">User List</h2>
      <table className="w-full table-auto">
        <thead>
          <tr>
            <th className="px-4 py-2 text-left text-gray-600">Username</th>
            <th className="px-4 py-2 text-left text-gray-600">Email</th>
            <th className="px-4 py-2 text-left text-gray-600">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="px-4 py-2 border-t">{where?.name?.contains}</td>
            <td className="px-4 py-2 border-t">{where?.email?.contains}</td>
            <td className="px-4 py-2 border-t">
              <Button variant="surface">Add Friend</Button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
