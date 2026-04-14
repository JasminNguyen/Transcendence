import { prisma } from "@/lib/prisma";

export async function deleteAssetRecord(recipeId: number, imageIndex: number) {
  await prisma.asset.deleteMany({
    where: { recipeId, sortOrder: imageIndex },
  });
  await prisma.recipe.update({
    where: { id: recipeId },
    data: { imageCount: imageIndex },
  });
}
