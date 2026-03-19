-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('GENERATING', 'COMPLETE', 'FAILED');

-- AlterTable
ALTER TABLE "RecipeDraft" ADD COLUMN     "status" "DraftStatus" NOT NULL DEFAULT 'COMPLETE',
ALTER COLUMN "draft" DROP NOT NULL;
