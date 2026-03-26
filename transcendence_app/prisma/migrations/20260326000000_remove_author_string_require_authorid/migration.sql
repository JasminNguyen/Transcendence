/*
  Warnings:

  - You are about to drop the column `author` on the `Recipe` table. All the data in the column will be lost.
  - Made the column `authorId` on table `Recipe` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "Recipe" DROP CONSTRAINT "Recipe_authorId_fkey";

-- Backfill: set any NULL authorId to the lowest existing user id
UPDATE "Recipe" SET "authorId" = (SELECT MIN(id) FROM "User") WHERE "authorId" IS NULL;

-- AlterTable
ALTER TABLE "Recipe"
  DROP COLUMN "author",
  ALTER COLUMN "authorId" SET NOT NULL,
  ALTER COLUMN "authorId" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
