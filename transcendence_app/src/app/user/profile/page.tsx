import { PrivateDataReq, PrivateDataOpt, UserPreferences } from "@/components/user/ProfileData";
import { getUser, getUserById } from "@/server/user/route";

export default async function UserProfile() {
  const user = await getUserById("1"); // Example user ID

  return (
    <>
      <PrivateDataReq user={user} />
      <PrivateDataOpt user={user} />
      <UserPreferences user={user} />
    </>
  );
}