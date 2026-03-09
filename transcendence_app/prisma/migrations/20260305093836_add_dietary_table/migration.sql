-- CreateTable
CREATE TABLE "Dietary" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Dietary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_RecipeDietary" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_RecipeDietary_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Dietary_name_key" ON "Dietary"("name");

-- CreateIndex
CREATE INDEX "_RecipeDietary_B_index" ON "_RecipeDietary"("B");

-- AddForeignKey
ALTER TABLE "_RecipeDietary" ADD CONSTRAINT "_RecipeDietary_A_fkey" FOREIGN KEY ("A") REFERENCES "Dietary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_RecipeDietary" ADD CONSTRAINT "_RecipeDietary_B_fkey" FOREIGN KEY ("B") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;
