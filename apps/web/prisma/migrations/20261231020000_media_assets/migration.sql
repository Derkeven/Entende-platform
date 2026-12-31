CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "fileName" TEXT,
  "size" INTEGER NOT NULL,
  "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "media_assets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "media_assets_visibility_check" CHECK ("visibility" IN ('PUBLIC', 'FOLLOWERS', 'PRIVATE'))
);
CREATE INDEX IF NOT EXISTS "media_assets_userId_createdAt_idx" ON "media_assets"("userId", "createdAt");
