/*
  Warnings:

  - You are about to drop the `ImageGenerationLog` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ImageGenerationLog" DROP CONSTRAINT "ImageGenerationLog_userId_fkey";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastImageGeneratedAt" TIMESTAMP(3);

-- DropTable
DROP TABLE "ImageGenerationLog";
