import fs from "fs";
import { prisma } from "../tools/client.mjs";
import { buildUserData } from "./helpers/helperUsers.mjs";

export async function seedUsers() {
  const data = JSON.parse(fs.readFileSync("./prisma/seeds/srcs/users.json", "utf-8"));

  const existing = await prisma.user.findFirst({
    where: { email: "johndoe@example.com" },
    select: { id: true },
  });

  if (existing) {
    console.log("↩︎ users already seeded");
    return false;
  }

  const usersData = await Promise.all(data.map((u) => buildUserData(u)));

  for (const u of usersData) {
    await prisma.user.create({ data: u });
  }

  console.log("↩︎ Users seeded");
  return true;
}
