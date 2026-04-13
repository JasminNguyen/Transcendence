/**
 * User list table section for the user-browser page.
 * It fetches browseable users from the API and renders them in a reusable table.
 * Each row shows the public user data needed by this page and one action button
 * used to send a friend request.
 */
import useUsers from "@/lib/users/useUsers";
import FlexibleTable from "@/components/reusable-components/FlexibleTable";
import type { User } from "@prisma/client";
import { UserWhere } from "./useUserSearch";
import UserActionButton from "./UserActionButton";

/**
 * Props accepted by the `UserTable` component.
 *
 * `K extends keyof User` means that `selectedFields` can only contain valid
 * field names from the Prisma `User` type.
 */
interface UserTableProps<K extends keyof User> {
  selectedFields: K[];
  userWhere: UserWhere;
  userId: string;
}

/**
 * Renders the browse-users table for the authenticated user.
 *
 * The component:
 * - fetches users with the `browse` scope so friends and pending requests are excluded
 * - delegates loading, error, and empty states to the shared table component
 * - passes the final rows and columns to the shared `FlexibleTable` component
 *
 * @param selectedFields User fields requested from the API.
 * @param userWhere Search filters built from the user-browser search state.
 * @param userId Logged-in user id, forwarded to the row action button.
 * @returns A table showing users that can still be added as friends.
 */
export default function UserTable<K extends keyof User>({
  selectedFields,
  userWhere,
  userId,
}: UserTableProps<K>) {
  // Keep long unbroken usernames/emails from overlapping adjacent content on narrow screens.
  const nameCellClassName = "break-words [overflow-wrap:anywhere]";
  const emailCellClassName = "break-all";

  const { users, loading, error } = useUsers<K>(userId, {
    selectedFields,
    userWhere,
    scope: "browse",
  });

  const displayableUsers = users.filter(
    (user): user is Partial<User> & Pick<User, "id"> => user.id !== undefined
  );

  return (
    <FlexibleTable
      title="User List"
      columns={[
        {
          id: "username",
          header: "Username",
          cellClassName: nameCellClassName,
          renderCell: (user) => user.username ?? "--",
        },
        {
          id: "email",
          header: "Email",
          cellClassName: emailCellClassName,
          renderCell: (user) => user.email ?? "--",
        },
        {
          id: "actions",
          header: "Actions",
          renderCell: (user) => <UserActionButton userId={userId} friendId={user.id} />,
        },
      ]}
      rows={displayableUsers}
      rowKey={(user) => user.id}
      loading={loading}
      error={error ? "Could not load users." : undefined}
      emptyState="No users found matching your criteria."
    />
  );
}
