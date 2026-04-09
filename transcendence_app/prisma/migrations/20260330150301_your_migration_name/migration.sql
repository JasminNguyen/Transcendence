-- Re-adding this constraint fails on fresh replays because it was already
-- created in 20260316130420_add_asset_model. Keep this migration idempotent.
ALTER TABLE "Asset" DROP CONSTRAINT IF EXISTS "Asset_userAvatarId_fkey";

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_userAvatarId_fkey" FOREIGN KEY ("userAvatarId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
