/*
  Warnings:

  - The primary key for the `User` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- DropForeignKey
ALTER TABLE "RawInput" DROP CONSTRAINT "RawInput_createdById_fkey";

-- DropForeignKey
ALTER TABLE "Recipe" DROP CONSTRAINT "Recipe_authorId_fkey";

-- DropForeignKey
ALTER TABLE "RecoveryCode" DROP CONSTRAINT "RecoveryCode_userId_fkey";

-- DropForeignKey
ALTER TABLE "Session" DROP CONSTRAINT "Session_userId_fkey";

-- DropForeignKey
ALTER TABLE "EmailVerificationToken" DROP CONSTRAINT "EmailVerificationToken_userId_fkey";

-- DropForeignKey
ALTER TABLE "_UserDietary" DROP CONSTRAINT "_UserDietary_B_fkey";

-- DropForeignKey
ALTER TABLE "_UserLikedRecipes" DROP CONSTRAINT "_UserLikedRecipes_B_fkey";

-- AlterTable
ALTER TABLE "RawInput" ALTER COLUMN "createdById" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "Recipe" ALTER COLUMN "authorId" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "RecoveryCode" ALTER COLUMN "userId" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "Session" ALTER COLUMN "userId" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "EmailVerificationToken" DROP COLUMN "userId",
ADD COLUMN "userId" TEXT NOT NULL;

-- AlterTable _UserDietary B -> TEXT
ALTER TABLE "_UserDietary" DROP CONSTRAINT "_UserDietary_AB_pkey";
ALTER TABLE "_UserDietary" DROP COLUMN "B";
ALTER TABLE "_UserDietary" ADD COLUMN "B" TEXT NOT NULL;
ALTER TABLE "_UserDietary" ADD CONSTRAINT "_UserDietary_AB_pkey" PRIMARY KEY ("A", "B");

-- CreateIndex
CREATE INDEX "_UserDietary_B_index" ON "_UserDietary"("B");

-- AlterTable _UserLikedRecipes B -> TEXT
ALTER TABLE "_UserLikedRecipes" DROP CONSTRAINT "_UserLikedRecipes_AB_pkey";
ALTER TABLE "_UserLikedRecipes" DROP COLUMN "B";
ALTER TABLE "_UserLikedRecipes" ADD COLUMN "B" TEXT NOT NULL;
ALTER TABLE "_UserLikedRecipes" ADD CONSTRAINT "_UserLikedRecipes_AB_pkey" PRIMARY KEY ("A", "B");

-- CreateIndex
CREATE INDEX "_UserLikedRecipes_B_index" ON "_UserLikedRecipes"("B");

-- AlterTable
ALTER TABLE "User" DROP CONSTRAINT "User_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "User_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "User_id_seq";

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecoveryCode" ADD CONSTRAINT "RecoveryCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RawInput" ADD CONSTRAINT "RawInput_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailVerificationToken" ADD CONSTRAINT "EmailVerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserDietary" ADD CONSTRAINT "_UserDietary_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserLikedRecipes" ADD CONSTRAINT "_UserLikedRecipes_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
