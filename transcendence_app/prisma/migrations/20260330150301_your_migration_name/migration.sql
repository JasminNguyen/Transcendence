-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_userAvatarId_fkey" FOREIGN KEY ("userAvatarId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
