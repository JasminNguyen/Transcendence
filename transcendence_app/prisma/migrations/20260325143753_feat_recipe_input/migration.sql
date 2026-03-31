/*
  Warnings:

  - You are about to drop the column `category` on the `Ingredient` table. All the data in the column will be lost.
  - You are about to drop the column `unit` on the `RecipeIngredient` table. All the data in the column will be lost.
  - The primary key for the `User` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `userId` on the `Session` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "RawInputSourceType" AS ENUM ('PASTE', 'OCR', 'URL');

-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('GENERATING', 'COMPLETE', 'FAILED');

-- DropForeignKey
ALTER TABLE "Session" DROP CONSTRAINT "Session_userId_fkey";

-- DropForeignKey
ALTER TABLE "EmailVerificationToken" DROP CONSTRAINT "EmailVerificationToken_userId_fkey";

-- DropForeignKey
ALTER TABLE "_UserDietary" DROP CONSTRAINT "_UserDietary_B_fkey";

-- DropForeignKey
ALTER TABLE "_UserLikedRecipes" DROP CONSTRAINT "_UserLikedRecipes_B_fkey";
ALTER TABLE "Asset" DROP CONSTRAINT IF EXISTS "Asset_userAvatarId_fkey";


-- AlterTable
ALTER TABLE "Ingredient" DROP COLUMN "category";

-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN     "authorId" INTEGER DEFAULT 1;

-- AlterTable
ALTER TABLE "RecipeIngredient" DROP COLUMN "unit";

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "tempSessionFor2FA" BOOLEAN NOT NULL DEFAULT false,
DROP COLUMN "userId",
ADD COLUMN     "userId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "EmailVerificationToken" DROP COLUMN "userId",
ADD COLUMN     "userId" INTEGER NOT NULL;

-- AlterTable _UserDietary B -> INTEGER
ALTER TABLE "_UserDietary" DROP CONSTRAINT "_UserDietary_AB_pkey";
ALTER TABLE "_UserDietary" DROP COLUMN "B";
ALTER TABLE "_UserDietary" ADD COLUMN "B" INTEGER NOT NULL;
ALTER TABLE "_UserDietary" ADD CONSTRAINT "_UserDietary_AB_pkey" PRIMARY KEY ("A", "B");

-- CreateIndex
CREATE INDEX "_UserDietary_B_index" ON "_UserDietary"("B");

-- AlterTable _UserLikedRecipes B -> INTEGER
ALTER TABLE "_UserLikedRecipes" DROP CONSTRAINT "_UserLikedRecipes_AB_pkey";
ALTER TABLE "_UserLikedRecipes" DROP COLUMN "B";
ALTER TABLE "_UserLikedRecipes" ADD COLUMN "B" INTEGER NOT NULL;
ALTER TABLE "_UserLikedRecipes" ADD CONSTRAINT "_UserLikedRecipes_AB_pkey" PRIMARY KEY ("A", "B");

-- CreateIndex
CREATE INDEX "_UserLikedRecipes_B_index" ON "_UserLikedRecipes"("B");

-- AlterTable
ALTER TABLE "User" DROP CONSTRAINT "User_pkey" CASCADE;

-- AlterTable
ALTER TABLE "User"
ADD COLUMN     "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "twoFactorSecret" TEXT,
ADD COLUMN     "twoFactorTemp" TEXT,
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL;

-- AddPrimaryKey
ALTER TABLE "User" ADD CONSTRAINT "User_pkey" PRIMARY KEY ("id");

-- CreateTable
CREATE TABLE "RecoveryCode" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "codeHash" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3),

    CONSTRAINT "RecoveryCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecipeStep" (
    "id" SERIAL NOT NULL,
    "recipeId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "RecipeStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RawInput" (
    "id" TEXT NOT NULL,
    "sourceType" "RawInputSourceType" NOT NULL,
    "rawText" TEXT NOT NULL,
    "cleanedText" TEXT,
    "hash" VARCHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" INTEGER,

    CONSTRAINT "RawInput_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecipeDraft" (
    "id" TEXT NOT NULL,
    "rawInputId" TEXT NOT NULL,
    "draft" JSONB,
    "confidence" DOUBLE PRECISION,
    "issues" JSONB,
    "status" "DraftStatus" NOT NULL DEFAULT 'COMPLETE',
    "model" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "providerResponseMeta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecipeDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecoveryCode_userId_idx" ON "RecoveryCode"("userId");

-- CreateIndex
CREATE INDEX "RecipeStep_recipeId_position_idx" ON "RecipeStep"("recipeId", "position");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailVerificationToken" ADD CONSTRAINT "EmailVerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecoveryCode" ADD CONSTRAINT "RecoveryCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET DEFAULT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipeStep" ADD CONSTRAINT "RecipeStep_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RawInput" ADD CONSTRAINT "RawInput_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipeDraft" ADD CONSTRAINT "RecipeDraft_rawInputId_fkey" FOREIGN KEY ("rawInputId") REFERENCES "RawInput"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserDietary" ADD CONSTRAINT "_UserDietary_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserLikedRecipes" ADD CONSTRAINT "_UserLikedRecipes_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
