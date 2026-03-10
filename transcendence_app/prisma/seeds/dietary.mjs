import { prisma } from "../tools/client.mjs";
import fs from "fs";

export async function seedDietary() {
  const data = JSON.parse(fs.readFileSync("./prisma/seeds/srcs/dietary.json", "utf-8"));
  const existing = await prisma.dietary.findFirst({
    select: { id: true }
  });

  if (existing) {
    console.log(`↩︎ Dietary are already seeded`);
    return false;
  }

  await Promise.all(
    data.map(r =>
      prisma.dietary.create({ data: r })
    )
  );

  console.log("↩︎ Dietary seeded");
  return true;
}
