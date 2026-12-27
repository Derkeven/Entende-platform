-- Add the nullable last-seen timestamp declared by the Prisma User model.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "lastSeenAt" TIMESTAMP(3);
