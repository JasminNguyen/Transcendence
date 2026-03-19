import { existsSync } from "fs";
import { join } from "path";
import { prisma } from "@/lib/prisma";
import checkUserLoggedIn from "@/lib/authCookie";
import GenerateImagesView from "./internal/GenerateImagesView";

export default async function GenerateImagesPage() {
  await checkUserLoggedIn();

  const recipes = await prisma.recipe.findMany({
    select: { id: true, name: true },
    orderBy: { id: "asc" },
  });

  const rows = recipes.map((r) => ({
    id: r.id,
    name: r.name,
    hasImage: existsSync(join(process.cwd(), "public", "recipes", String(r.id), "0.webp")),
  }));

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Generate Recipe Images</h1>
      <p className="text-gray-500 text-sm">
        Uses DALL-E 3 standard (1024×1024). Each generation costs ~$0.04.
      </p>
      <GenerateImagesView recipes={rows} />
    </div>
  );
}
