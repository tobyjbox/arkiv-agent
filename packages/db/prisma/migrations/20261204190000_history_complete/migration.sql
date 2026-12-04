-- AlterTable
ALTER TABLE "SyncState" ADD COLUMN "historyCompleteAtMs" BIGINT;
-- An index that already exists (Tiramisu, built before networks) has its history: mark it complete.
UPDATE "SyncState" SET "historyCompleteAtMs" = "syncedAtMs" WHERE "indexedBlock" > 0;
