-- CreateEnum
CREATE TYPE "RawInputSourceType" AS ENUM ('PASTE', 'OCR', 'URL');

-- CreateTable
CREATE TABLE "RawInput" (
    "id" TEXT NOT NULL,
    "sourceType" "RawInputSourceType" NOT NULL,
    "rawText" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "latestDraftId" TEXT,

    CONSTRAINT "RawInput_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecipeDraft" (
    "id" TEXT NOT NULL,
    "rawInputId" TEXT NOT NULL,
    "version" INTEGER,
    "draft" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION,
    "issues" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecipeDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RawInput_latestDraftId_key" ON "RawInput"("latestDraftId");

-- AddForeignKey
ALTER TABLE "RawInput" ADD CONSTRAINT "RawInput_latestDraftId_fkey" FOREIGN KEY ("latestDraftId") REFERENCES "RecipeDraft"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipeDraft" ADD CONSTRAINT "RecipeDraft_rawInputId_fkey" FOREIGN KEY ("rawInputId") REFERENCES "RawInput"("id") ON DELETE CASCADE ON UPDATE CASCADE;
