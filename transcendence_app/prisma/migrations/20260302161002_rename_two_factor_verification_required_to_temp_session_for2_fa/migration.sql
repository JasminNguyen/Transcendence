/*
  Warnings:

  - You are about to drop the column `twoFactorVerificationRequired` on the `Session` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Session" DROP COLUMN "twoFactorVerificationRequired",
ADD COLUMN     "tempSessionFor2FA" BOOLEAN NOT NULL DEFAULT false;
