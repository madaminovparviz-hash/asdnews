CREATE TABLE IF NOT EXISTS "PublicationDraft" (
  "publicationId" TEXT NOT NULL PRIMARY KEY,
  "version" TEXT NOT NULL,
  "payload" TEXT NOT NULL,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE IF NOT EXISTS "PublicationRevision" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "publicationId" TEXT NOT NULL,
  "payload" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "PublicationRevision_publicationId_createdAt_idx" ON "PublicationRevision"("publicationId", "createdAt");
CREATE INDEX IF NOT EXISTS "PrayerRequest_status_createdAt_idx" ON "PrayerRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ContactMessage_status_createdAt_idx" ON "ContactMessage"("status", "createdAt");
