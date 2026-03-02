/*
  Warnings:

  - You are about to drop the column `latestDraftId` on the `RawInput` table. All the data in the column will be lost.
  - You are about to drop the column `normalizedRaw` on the `RawInput` table. All the data in the column will be lost.
  - You are about to drop the column `version` on the `RecipeDraft` table. All the data in the column will be lost.
  - Added the required column `model` to the `RecipeDraft` table without a default value. This is not possible if the table is not empty.
  - Added the required column `promptVersion` to the `RecipeDraft` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "RawInput" DROP CONSTRAINT "RawInput_latestDraftId_fkey";

-- DropIndex
DROP INDEX "RawInput_latestDraftId_key";

-- AlterTable
ALTER TABLE "RawInput" DROP COLUMN "latestDraftId",
DROP COLUMN "normalizedRaw",
ADD COLUMN     "cleanedText" TEXT,
ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "hash" VARCHAR(64);

-- AlterTable
ALTER TABLE "RecipeDraft" DROP COLUMN "version",
ADD COLUMN     "model" TEXT NOT NULL,
ADD COLUMN     "promptVersion" TEXT NOT NULL,
ADD COLUMN     "providerResponseMeta" JSONB;

-- AddForeignKey
ALTER TABLE "RawInput" ADD CONSTRAINT "RawInput_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
