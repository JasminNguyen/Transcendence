import fs from "fs";
import { prisma } from "../tools/client.mjs";
import { buildUserData } from "./helpers/helperUsers.mjs";

export async function seedUsers() {
  const data = JSON.parse(
    fs.readFileSync("./prisma/seeds/srcs/users.json", "utf-8")
  );

  const existing = await prisma.user.findFirst({
    select: { id: true },
  });

  if (existing) {
    console.log("↩︎ users already seeded");
    return false;
  }

  const usersData = await Promise.all(data.map((u) => buildUserData(u)));

  await Promise.all(
    usersData.map((u) =>
      prisma.user.create({
        data: u,
      })
    )
  );

  console.log("↩︎ Users seeded");
  return true;
}
