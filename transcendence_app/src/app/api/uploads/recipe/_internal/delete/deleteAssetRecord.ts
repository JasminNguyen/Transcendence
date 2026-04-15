import { prisma } from "@/lib/prisma";

export async function deleteAssetRecord(recipeId: number, imageIndex: number) {
  await prisma.asset.deleteMany({
    where: { recipeId, sortOrder: imageIndex },
  });

  const assetsToShift = await prisma.asset.findMany({
    where: { recipeId, sortOrder: { gt: imageIndex } },
    orderBy: { sortOrder: "asc" },
  });

  if (assetsToShift.length > 0) {
    await prisma.$transaction(
      assetsToShift.map((asset) => {
        const newIndex = asset.sortOrder! - 1;
        const newUrl = `/recipes/${recipeId}/${newIndex}.webp`;
        return prisma.asset.update({
          where: { id: asset.id },
          data: { sortOrder: newIndex, url: newUrl, storageKey: newUrl },
        });
      })
    );
  }

  await prisma.recipe.update({
    where: { id: recipeId },
    data: { imageCount: { decrement: 1 } },
  });
}
