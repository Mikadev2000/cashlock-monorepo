CREATE TABLE audit_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id),
    entity_type VARCHAR(50) NOT NULL,
    entity_id   UUID NOT NULL,
    action      VARCHAR(20) NOT NULL,
    payload     TEXT,
    timestamp   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION audit_transaction()
RETURNS TRIGGER AS $$
DECLARE
  affected_row transactions%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    affected_row := OLD;
  ELSE
    affected_row := NEW;
  END IF;

  INSERT INTO audit_log (user_id, entity_type, entity_id, action, payload)
  VALUES (
    affected_row.user_id,
    'TRANSACTION',
    affected_row.id,
    TG_OP,
    row_to_json(affected_row)::text
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_transaction
AFTER INSERT OR UPDATE OR DELETE ON transactions
FOR EACH ROW EXECUTE FUNCTION audit_transaction();
