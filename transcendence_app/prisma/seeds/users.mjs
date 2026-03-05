import fs from "fs";
import { prisma } from "../tools/client.mjs";
import { buildUserData } from "./helpers/helperUsers.mjs"


export async function seedUsers() {
  const data = JSON.parse(
    fs.readFileSync("./prisma/seeds/srcs/users.json", "utf-8")
  );

  const existing = await prisma.user.findFirst({
    select: { id: true }
  });

  if (existing) {
    console.log("↩︎ users already seeded");
    return false;
  }

  await Promise.all(
    data.map((u) =>
      prisma.user.create({
        data: buildUserData(u),
      })
    )
  );

  return true;
}
