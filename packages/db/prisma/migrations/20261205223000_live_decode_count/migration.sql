-- The change feed counts older live records awaiting decode on every poll.
-- Keep decoded and historical records out of the index so the count scans only pending live rows.
CREATE INDEX "Entity_live_decode_waiting_idx" ON "Entity"("status", "createdAtBlock")
WHERE "status" = 'live' AND "decodedBlock" IS NULL;
