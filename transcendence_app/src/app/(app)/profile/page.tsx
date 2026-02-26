import ProfilePageView from "./ProfilePageView";
import checkUserLoggedIn from "@/lib/authCookie";

// ============================================================================
// Page Component
// ============================================================================

/**
 * Render the user profile layout with avatar panel and profile sections.
 */
export default async function UserProfile() {
  const user = await checkUserLoggedIn();

  // Optional: Add save handler for field updates
  // const handleFieldSave = async (fieldName: string, value: string) => {
  //   'use server';
  //   // TODO: Call API to update user field
  // };
  return <ProfilePageView user={user} />;
}