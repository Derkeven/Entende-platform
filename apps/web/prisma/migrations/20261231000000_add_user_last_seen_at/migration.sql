-- Keep the deployed database aligned with the User model.
-- Nullable so existing accounts remain valid and no historical value is fabricated.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "lastSeenAt" TIMESTAMP(3);
