/**
 * User list table section for the user-browser page.
 * It renders the tabular user content and action controls shown below the search area.
 */
import { Button } from "@/components/reusable-components/Button";
import useUsers from "@/lib/users/useUsers";
import { UserWhere } from "./useUserSearch";
import type { User } from "@prisma/client";

interface UserTableProps<K extends keyof User> {
  selectedFields: K[];
  userWhere: UserWhere;
  userId: string;
}

const handleAddFriend = async (idUser: string, idFriend: string) => {
  const response = await fetch("/api/friends", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      idUser,
      idFriend,
    }),
  });

  if (!response.ok) {
    let errorMessage = "Could not add friend";

    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        errorMessage = body.error;
      }
    } catch (parseError) {
      console.error("Failed to parse friendadd error response as JSON", parseError);
    }

    throw new Error(errorMessage);
  }
};

export default function UserTable<K extends keyof User>({
  selectedFields,
  userWhere,
  userId,
}: UserTableProps<K>) {
  const { users, total = 0, loading, error } = useUsers<K>(userId, {
    selectedFields,
    userWhere,
    scope: "browse",
  });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>error_in_the_page</div>;
  if (!selectedFields.length) return <div>No fields specified</div>;

  const displayableUsers = users.filter(
    (user): user is Partial<User> & Pick<User, "id"> => user.id !== undefined
  );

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
          {displayableUsers.map((user) => (
            <tr key={user.id}>
              <td className="px-4 py-2 border-t">{user.username ?? "--"}</td>
              <td className="px-4 py-2 border-t">{user.email ?? "--"}</td>
              <td className="px-4 py-2 border-t">
                {/* <Button variant="surface">Add Friend</Button> */}
                <Button
                  type="button"
                  onClick={() => handleAddFriend(userId, user.id)}
                  variant="surface"
                >
                  Add Friend
                </Button>
                {/* <Button type="button" onClick={handleSave} disabled={isSaving} variant="surface">
            {isSaving ? "Saving..." : "Save"} */}
                {/* </Button> */}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
