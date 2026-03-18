import ProfilePageView from "./ProfilePageView";
import checkUserLoggedIn from "@/lib/authCookie";
import { prisma } from "@/lib/prisma";

/**
 * Render the user profile layout with avatar panel and profile sections.
 */
export default async function UserProfile() {
  const user = await checkUserLoggedIn();

  const userWithDietaries = await prisma.user.findUnique({
    where: { id: user.id },
    include: { dietaries: true },
  });

  const profileUser = {
    username: user.username,
    email: user.email,
    name: user.name,
    dateOfBirth: user.dateOfBirth?.toISOString() ?? null,
    country: user.country ?? undefined,
    city: user.city ?? undefined,
    dietaries: userWithDietaries?.dietaries.map((d) => d.name) ?? [],
  };

  return <ProfilePageView user={profileUser} />;
}
