/**
 * Reusable table for one friend-browser list section.
 *
 * This component only renders UI. It does not fetch data itself.
 */
import type { User } from "@prisma/client";

interface FriendsTableProps {
  title: string;
  users: Partial<User>[];
  loading: boolean;
  error: Error | null;
  emptyMessage: string;
}

export default function FriendsTable({
  title,
  users,
  loading,
  error,
  emptyMessage,
}: FriendsTableProps) {
  const displayableUsers = users.filter(
    (user): user is Partial<User> & Pick<User, "id"> => user.id !== undefined
  );

  if (loading) {
    return (
      <div className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-md">
        <h2 className="mb-4 text-2xl font-bold">{title}</h2>
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-md">
        <h2 className="mb-4 text-2xl font-bold">{title}</h2>
        <p className="text-red-600">Could not load this list right now.</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-md">
      <h2 className="mb-4 text-2xl font-bold">{title}</h2>

      {displayableUsers.length === 0 ? (
        <p className="text-gray-600">{emptyMessage}</p>
      ) : (
        <table className="w-full table-auto">
          <thead>
            <tr>
              <th className="px-4 py-2 text-left text-gray-600">Username</th>
              <th className="px-4 py-2 text-left text-gray-600">Email</th>
            </tr>
          </thead>
          <tbody>
            {displayableUsers.map((user) => (
              <tr key={user.id}>
                <td className="border-t px-4 py-2">{user.username ?? "--"}</td>
                <td className="border-t px-4 py-2">{user.email ?? "--"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
