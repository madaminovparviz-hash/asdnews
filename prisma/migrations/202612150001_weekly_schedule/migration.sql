CREATE TABLE IF NOT EXISTS "ScheduleSettings" ("id" TEXT NOT NULL PRIMARY KEY);
CREATE TABLE IF NOT EXISTS "WeeklySlot" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "weekday" INTEGER NOT NULL,
  "time" TEXT NOT NULL,
  "duration" INTEGER NOT NULL,
  "category" TEXT NOT NULL,
  "titleRu" TEXT NOT NULL,
  "titleTj" TEXT NOT NULL,
  "descriptionRu" TEXT NOT NULL,
  "descriptionTj" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "updatedAt" DATETIME NOT NULL
);
CREATE INDEX IF NOT EXISTS "WeeklySlot_enabled_weekday_time_idx" ON "WeeklySlot"("enabled", "weekday", "time");
CREATE TABLE IF NOT EXISTS "ScheduleException" (
  "slotId" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "replacementDay" TEXT,
  "replacementTime" TEXT,
  PRIMARY KEY ("slotId", "day"),
  FOREIGN KEY ("slotId") REFERENCES "WeeklySlot"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ScheduleException_day_idx" ON "ScheduleException"("day");
CREATE INDEX IF NOT EXISTS "ScheduleException_replacementDay_idx" ON "ScheduleException"("replacementDay");
