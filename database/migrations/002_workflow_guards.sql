CREATE FUNCTION guard_application_link() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM inquiries i JOIN listings l ON l.id=i.listing_id
  WHERE i.id=NEW.inquiry_id AND i.user_id=NEW.user_id AND l.unit_id=NEW.unit_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application must match the inquiry' USING ERRCODE='23514'; END IF;
  IF TG_OP='UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NOT (
    (OLD.status='submitted' AND NEW.status='review') OR
    (OLD.status='review' AND NEW.status IN ('approved','rejected'))
  ) THEN RAISE EXCEPTION 'Invalid application transition' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER application_link BEFORE INSERT OR UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION guard_application_link();
CREATE FUNCTION guard_payment_amount() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM rent_schedules s WHERE s.id=NEW.schedule_id AND s.amount_cents=NEW.amount_cents FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment amount must equal schedule amount' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payment_amount BEFORE INSERT OR UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION guard_payment_amount();
CREATE TABLE renewal_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lease_id uuid NOT NULL REFERENCES leases,
  current_end date NOT NULL,
  proposed_end date NOT NULL CHECK(proposed_end>current_end),
  offered_by uuid NOT NULL REFERENCES users,
  accepted_at timestamptz,
  UNIQUE(lease_id,current_end,proposed_end)
);
