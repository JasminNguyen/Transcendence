import { prisma } from "@/lib/prisma";

export async function createRecipeImageRecord(
  url: string,
  sizeBytes: number,
  recipeImageIndex: number,
  sanitizedRecipeId: number
) {
  await prisma.asset.create({
    data: {
      kind: "RECIPE_IMAGE",
      storageKey: url,
      url: url,
      mimeType: "image/webp",
      sizeBytes: sizeBytes,
      width: 1024,
      height: 1024,
      sortOrder: recipeImageIndex,
      recipe: {
        connect: { id: sanitizedRecipeId },
      },
    },
  });

  await prisma.recipe.update({
    where: { id: sanitizedRecipeId },
    data: { imageCount: recipeImageIndex + 1 },
  });
}
