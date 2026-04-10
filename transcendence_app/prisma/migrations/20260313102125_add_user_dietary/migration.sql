-- CreateTable
CREATE TABLE "_UserDietary" (
    "A" INTEGER NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_UserDietary_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_UserDietary_B_index" ON "_UserDietary"("B");

-- AddForeignKey
ALTER TABLE "_UserDietary" ADD CONSTRAINT "_UserDietary_A_fkey" FOREIGN KEY ("A") REFERENCES "Dietary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserDietary" ADD CONSTRAINT "_UserDietary_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
