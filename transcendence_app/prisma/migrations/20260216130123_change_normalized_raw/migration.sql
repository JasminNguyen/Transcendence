/*
  Warnings:

  - The `normalizedRaw` column on the `RawInput` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "RawInput" DROP COLUMN "normalizedRaw",
ADD COLUMN     "normalizedRaw" JSONB;
