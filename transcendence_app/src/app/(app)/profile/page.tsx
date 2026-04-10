import ProfilePageView from "./ProfilePageView";
import checkUserLoggedIn from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";

/**
 * Render the user profile layout with avatar panel and profile sections.
 */
export default async function UserProfile() {
  const user = await checkUserLoggedIn();

  // Fetch the user's avatar URL along with other profile information to pass to the ProfilePageView component.
  const userWithAvatar = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      username: true,
      email: true,
      name: true,
      dateOfBirth: true,
      country: true,
      city: true,
      avatar: {
        select: {
          url: true,
        },
      },
    },
  });

  const profileUser = {
    username: user.username,
    email: user.email,
    name: user.name,
    dateOfBirth: user.dateOfBirth?.toISOString() ?? null,
    country: user.country ?? undefined,
    city: user.city ?? undefined,
    avatarUrl: userWithAvatar?.avatar?.url ?? null,
  };

  return <ProfilePageView user={profileUser} />;
}
