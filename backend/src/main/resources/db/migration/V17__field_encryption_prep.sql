-- Prepare columns for application-level field encryption (see SECURITY.md).
--
-- The backend encrypts a small set of sensitive, never-queried columns with
-- AES-256-GCM (Google Tink) before they reach Postgres. Ciphertext is stored as
-- text ("enc1:<base64>"), so numeric/short columns must become TEXT.
-- The values themselves are encrypted by EncryptionBackfillRunner on startup,
-- because the key lives in the application, never in the database.

ALTER TABLE app.locations
    ALTER COLUMN address   TYPE TEXT,
    ALTER COLUMN latitude  TYPE TEXT USING latitude::text,
    ALTER COLUMN longitude TYPE TEXT USING longitude::text;

-- ─── audit trigger: data minimisation ────────────────────────────────────────
-- The audit log records who changed what and when. It does not need a second
-- copy of the free-text description, so leave it out of the snapshot.
--
-- When a user is deleted, their transactions are removed by ON DELETE CASCADE.
-- Writing audit rows for a user that no longer exists would break the audit_log
-- foreign key and block the delete, so skip auditing in that case.

CREATE OR REPLACE FUNCTION public.audit_transaction()
RETURNS TRIGGER AS $$
DECLARE
  affected_row app.transactions%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    affected_row := OLD;
  ELSE
    affected_row := NEW;
  END IF;

  IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM app.users WHERE id = OLD.user_id) THEN
    RETURN OLD;
  END IF;

  INSERT INTO app.audit_log (user_id, entity_type, entity_id, action, payload)
  VALUES (
    affected_row.user_id,
    'TRANSACTION',
    affected_row.id,
    TG_OP,
    (to_jsonb(affected_row) - 'description')::text
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Remove plaintext descriptions already copied into historical audit snapshots.
-- Only JSON payloads are touched; anything else is left as it is.
UPDATE app.audit_log
SET payload = (payload::jsonb - 'description')::text
WHERE entity_type = 'TRANSACTION'
  -- CASE guarantees the cast only runs on JSON payloads (AND does not short-circuit).
  AND CASE WHEN payload LIKE '{%' THEN payload::jsonb ? 'description' ELSE false END;
