/**
 * User list table section for the user-browser page.
 * It renders the tabular user content and action controls shown below the search area.
 */
// import { Button } from "@/components/reusable-components/Button";
import useUsers from "@/lib/users/useUsers";
import { UserWhere } from "./useUserSearch";
import type { User } from "@prisma/client";
import FlexibleTable from "@/components/reusable-components/FlexibleTable";
import UserActionButton from "./UserActionButton";

interface UserTableProps<K extends keyof User> {
  selectedFields: K[];
  userWhere: UserWhere;
  userId: string;
}

export default function UserTable<K extends keyof User>({
  selectedFields,
  userWhere,
  userId,
}: UserTableProps<K>) {
  const { users, total = 0, loading, error } = useUsers<K>(userId, { selectedFields, userWhere, scope: "browse" });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>error_in_the_page</div>;
  if (!selectedFields.length) return <div>No fields specified</div>;

  const displayableUsers = users.filter(
    (user): user is Partial<User> & Pick<User, "id"> => user.id !== undefined
  );

  return (
    <FlexibleTable
      title="User List"
      columns={[
        { id: "username", header: "Username", renderCell: (user) => user.username ?? "--" },
        { id: "email", header: "Email", renderCell: (user) => user.email ?? "--" },
        { id: "actions", header: "Actions", renderCell: (user) => (<UserActionButton userId={userId} friendId={user.id} />) },
      ]}
      rows={displayableUsers}
      rowKey={(user) => user.id}
      loading={loading}
      error={error ? "Could not load users." : undefined}
      emptyState="No users found matching your criteria."
    />
  );
}