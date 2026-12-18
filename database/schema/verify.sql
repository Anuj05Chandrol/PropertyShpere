\set ON_ERROR_STOP on
BEGIN;
SELECT 'monthly due dates preserve anchor' AS check, array_agg(d ORDER BY d) AS actual
  FROM monthly_due_dates('2028-01-31','2028-05-01') d;
DO $$
BEGIN
  IF (SELECT array_agg(d ORDER BY d) FROM monthly_due_dates('2028-01-31','2028-05-01') d)
      <> ARRAY['2028-01-31','2028-02-29','2028-03-31','2028-04-30']::date[] THEN
    RAISE EXCEPTION 'Incorrect rent dates';
  END IF;
END $$;
DO $$
DECLARE active_row leases%ROWTYPE;
DECLARE schedule_row rent_schedules%ROWTYPE;
BEGIN
  SELECT * INTO STRICT active_row FROM leases WHERE id='60000000-0000-4000-8000-000000000099';
  BEGIN
    UPDATE leases SET signed_at=NULL WHERE id=active_row.id;
    RAISE EXCEPTION 'An active lease unexpectedly accepted a null contract signature';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'Database rejected an unsigned active lease';
  END;
  SELECT * INTO STRICT schedule_row FROM rent_schedules WHERE lease_id=active_row.id LIMIT 1;
  BEGIN
    INSERT INTO payments(schedule_id,reference,amount_cents) VALUES(schedule_row.id,'verification-mismatch',schedule_row.amount_cents+1);
    RAISE EXCEPTION 'Database unexpectedly accepted a payment amount mismatch';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'Database rejected a payment amount mismatch';
  END;
END $$;
SELECT name, applied_at FROM schema_migrations ORDER BY name;
SELECT status, count(*) FROM applications GROUP BY status ORDER BY status;
SELECT status, count(*) FROM leases GROUP BY status ORDER BY status;
SELECT action, count(*) FROM audit_logs GROUP BY action ORDER BY action;
SELECT 'unreconciled payments' AS check,count(*) AS actual FROM payments p JOIN rent_schedules s ON s.id=p.schedule_id WHERE p.amount_cents<>s.amount_cents;
SELECT 'active overlap' AS check,count(*) AS actual FROM leases a JOIN leases b ON a.unit_id=b.unit_id AND a.id<b.id WHERE a.status='active' AND b.status='active' AND daterange(a.starts_on,a.ends_on,'[)') && daterange(b.starts_on,b.ends_on,'[)');
ROLLBACK;
