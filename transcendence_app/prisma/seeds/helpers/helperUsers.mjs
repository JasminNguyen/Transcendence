import bcrypt from "bcrypt";

export async function buildUserData(u) {
  const hashedPassword = await bcrypt.hash(u.password, 10);

  return {
    name: u.name,
    email: u.email,
    username: u.username,
    password: hashedPassword,
    dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth) : null,
    country: u.country || null,
    city: u.city || null,
    emailVerified: true, // seeded users are pre-verified for development/testing
  };
}
