export function buildUserData(u) {
  return {
    name: u.name,
    email: u.email,
    username: u.username,
    password: u.password,
    dateOfBirth: u.dateOfBirth ? new Date(u.dateOfBirth) : null,
    country: u.country || null,
    city: u.city || null,
  };
}


