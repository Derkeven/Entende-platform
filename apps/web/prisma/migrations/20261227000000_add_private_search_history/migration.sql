-- Private search history for personalization. Each account can only read its own rows.
CREATE TABLE IF NOT EXISTS "search_history" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "query" TEXT NOT NULL,
  "tab" TEXT NOT NULL DEFAULT 'people',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "search_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "search_history_userId_createdAt_idx"
  ON "search_history"("userId", "createdAt" DESC);
DO $$ BEGIN
  ALTER TABLE "search_history"
    ADD CONSTRAINT "search_history_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
