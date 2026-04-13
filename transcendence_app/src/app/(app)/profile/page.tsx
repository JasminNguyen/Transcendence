import ProfilePageView from "./ProfilePageView";
import checkUserLoggedIn from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";

/**
 * Render the user profile layout with avatar panel and profile sections.
 */
export default async function UserProfile() {
  const user = await checkUserLoggedIn();

  // Fetch the user's avatar URL and dietaries to pass to the ProfilePageView component.
  const userWithData = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      username: true,
      email: true,
      name: true,
      dateOfBirth: true,
      country: true,
      city: true,
      twoFactorEnabled: true,
      dietaries: true,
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
    twoFactorEnabled: userWithData?.twoFactorEnabled ?? false,
    dietaries: userWithData?.dietaries.map((d) => d.name) ?? [],
    avatarUrl: userWithData?.avatar?.url ?? null,
  };

  return <ProfilePageView user={profileUser} />;
}
