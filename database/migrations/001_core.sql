CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE roles (name text PRIMARY KEY);
INSERT INTO roles VALUES ('owner'),('broker'),('prospect'),('tenant'),('facility'),('admin');
CREATE TABLE permissions (role text REFERENCES roles, permission text, PRIMARY KEY(role,permission));
INSERT INTO permissions VALUES ('owner','portfolio'),('broker','leasing'),('prospect','apply'),('tenant','tenancy'),('facility','maintenance'),('admin','administration');
CREATE TABLE users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE, name text NOT NULL, role text NOT NULL REFERENCES roles, password_hash text NOT NULL);
CREATE TABLE user_sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users, token_hash text NOT NULL UNIQUE, expires_at timestamptz NOT NULL, revoked_at timestamptz);
CREATE TABLE properties (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, city text NOT NULL, address text NOT NULL, latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90), longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180), valuation_cents bigint NOT NULL CHECK(valuation_cents > 0));
CREATE TABLE property_ownership (property_id uuid REFERENCES properties, user_id uuid REFERENCES users, PRIMARY KEY(property_id,user_id));
CREATE TABLE property_assignments (property_id uuid REFERENCES properties, user_id uuid REFERENCES users, PRIMARY KEY(property_id,user_id));
CREATE TABLE property_images (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), property_id uuid NOT NULL REFERENCES properties, url text NOT NULL, alt text NOT NULL);
CREATE TABLE units (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), property_id uuid NOT NULL REFERENCES properties, label text NOT NULL, bedrooms int NOT NULL CHECK(bedrooms >= 0), UNIQUE(property_id,label));
CREATE TABLE listings (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unit_id uuid NOT NULL REFERENCES units, title text NOT NULL, description text NOT NULL, rent_cents int NOT NULL CHECK(rent_cents>0), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')));
CREATE UNIQUE INDEX one_published_listing ON listings(unit_id) WHERE status='published';
CREATE TABLE listing_history (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, listing_id uuid NOT NULL REFERENCES listings, snapshot jsonb NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now());
CREATE FUNCTION record_listing() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO listing_history(listing_id,snapshot) VALUES(NEW.id,to_jsonb(NEW)); RETURN NEW; END $$;
CREATE TRIGGER listing_history_trigger AFTER INSERT OR UPDATE ON listings FOR EACH ROW EXECUTE FUNCTION record_listing();
CREATE TABLE inquiries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), listing_id uuid NOT NULL REFERENCES listings, user_id uuid NOT NULL REFERENCES users, message text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE site_visits (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), inquiry_id uuid NOT NULL REFERENCES inquiries, scheduled_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','confirmed','completed','cancelled')), UNIQUE(inquiry_id,scheduled_at));
CREATE TABLE applications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), inquiry_id uuid NOT NULL REFERENCES inquiries, unit_id uuid NOT NULL REFERENCES units, user_id uuid NOT NULL REFERENCES users, note text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','review','approved','rejected')), UNIQUE(unit_id,user_id), UNIQUE(id,unit_id,user_id));
CREATE TABLE leases (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), application_id uuid NOT NULL UNIQUE, unit_id uuid NOT NULL REFERENCES units, user_id uuid NOT NULL REFERENCES users, starts_on date NOT NULL, ends_on date NOT NULL, rent_cents int NOT NULL CHECK(rent_cents>0), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active')), signed_at timestamptz, CHECK(starts_on<ends_on), CHECK(status<>'active' OR signed_at IS NOT NULL), FOREIGN KEY(application_id,unit_id,user_id) REFERENCES applications(id,unit_id,user_id), EXCLUDE USING gist (unit_id WITH =, daterange(starts_on,ends_on,'[)') WITH &&) WHERE(status='active'));
CREATE FUNCTION require_lease_approval() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status='active' THEN
    PERFORM 1 FROM applications WHERE id=NEW.application_id AND status='approved' FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Lease requires approved application' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_lease BEFORE INSERT OR UPDATE ON leases FOR EACH ROW EXECUTE FUNCTION require_lease_approval();
CREATE TABLE lease_occupants (lease_id uuid REFERENCES leases, name text, PRIMARY KEY(lease_id,name));
CREATE TABLE lease_renewals (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lease_id uuid NOT NULL REFERENCES leases, previous_end date NOT NULL, new_end date NOT NULL CHECK(new_end>previous_end), renewed_at timestamptz NOT NULL DEFAULT now(), UNIQUE(lease_id,new_end));
CREATE TABLE rent_schedules (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lease_id uuid NOT NULL REFERENCES leases, due_on date NOT NULL, amount_cents int NOT NULL CHECK(amount_cents>0), UNIQUE(lease_id,due_on));
CREATE TABLE payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), schedule_id uuid NOT NULL UNIQUE REFERENCES rent_schedules, reference text NOT NULL UNIQUE, amount_cents int NOT NULL CHECK(amount_cents>0), recorded_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE deposits (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lease_id uuid NOT NULL UNIQUE REFERENCES leases, amount_cents int NOT NULL CHECK(amount_cents>0), status text NOT NULL DEFAULT 'held' CHECK(status IN ('held','returned')));
CREATE TABLE maintenance_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lease_id uuid NOT NULL REFERENCES leases, description text NOT NULL, status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','assigned','in_progress','resolved')), cost_cents int NOT NULL DEFAULT 0 CHECK(cost_cents>=0));
CREATE TABLE maintenance_assignments (request_id uuid PRIMARY KEY REFERENCES maintenance_requests, user_id uuid NOT NULL REFERENCES users);
CREATE TABLE maintenance_history (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, request_id uuid NOT NULL REFERENCES maintenance_requests, status text NOT NULL, actor_id uuid NOT NULL REFERENCES users, recorded_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE documents (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lease_id uuid REFERENCES leases, application_id uuid REFERENCES applications, uploader_id uuid NOT NULL REFERENCES users, name text NOT NULL, content bytea NOT NULL, CHECK(num_nonnulls(lease_id,application_id)=1), CHECK(octet_length(content) BETWEEN 1 AND 1048576));
CREATE VIEW application_documents AS SELECT id,application_id,name,uploader_id FROM documents WHERE application_id IS NOT NULL;
CREATE TABLE notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users, message text NOT NULL, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), event_key text UNIQUE);
CREATE TABLE audit_logs (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor_id uuid REFERENCES users, action text NOT NULL, request_id uuid NOT NULL, resource_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE background_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users, message text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','done','failed')), attempts int NOT NULL DEFAULT 0, available_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE webhook_events (event_id text PRIMARY KEY, provider text NOT NULL, payload_hash text NOT NULL, received_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX units_property_idx ON units(property_id);
CREATE INDEX listings_status_price_idx ON listings(status,rent_cents);
CREATE INDEX inquiries_user_idx ON inquiries(user_id);
CREATE INDEX applications_user_idx ON applications(user_id);
CREATE INDEX leases_user_idx ON leases(user_id);
CREATE INDEX schedules_due_idx ON rent_schedules(due_on);
CREATE INDEX notifications_user_idx ON notifications(user_id,created_at DESC);
CREATE INDEX jobs_pending_idx ON background_jobs(available_at) WHERE status='pending';
CREATE VIEW public_listings AS
SELECT l.id,l.unit_id,l.title,l.description,l.rent_cents,u.bedrooms,p.name AS property,p.city,p.address,p.latitude,p.longitude,
(SELECT pi.url FROM property_images pi WHERE pi.property_id=p.id ORDER BY pi.id LIMIT 1) AS image_url
FROM listings l JOIN units u ON u.id=l.unit_id JOIN properties p ON p.id=u.property_id
WHERE l.status='published' AND NOT EXISTS (
 SELECT FROM leases x WHERE x.unit_id=l.unit_id AND x.status='active' AND daterange(x.starts_on,x.ends_on,'[)') @> current_date
);
