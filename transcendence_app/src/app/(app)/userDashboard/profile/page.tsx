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

  const profileUser = {
    username: user.username,
    email: user.email,
    name: user.name,
    dateOfBirth: user.dateOfBirth?.toISOString() ?? null,
    country: user.country ?? undefined,
    city: user.city ?? undefined,
  };

  return <ProfilePageView user={profileUser} />;
}