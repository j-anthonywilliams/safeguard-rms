BEGIN;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS asset_number text NOT NULL DEFAULT '';
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '';
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS condition_note text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS equipment_inventory_audit(id text PRIMARY KEY, customer_id text NOT NULL, equipment_id text NOT NULL, actor_id text NOT NULL, action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS equipment_requests(id text PRIMARY KEY, customer_id text NOT NULL, user_id text NOT NULL REFERENCES users(id), equipment_type text NOT NULL, quantity integer NOT NULL CHECK(quantity>0), needed_date date, reason text NOT NULL, status text NOT NULL DEFAULT 'Pending', review_note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE OR REPLACE FUNCTION safeguard_equipment_request_notice() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
 INSERT INTO workflow_notifications(id,customer_id,recipient_id,event_key,event_type,title,body,target_path)
 SELECT gen_random_uuid()::text,NEW.customer_id,u.id,'equipment-request:'||NEW.id,'equipment_request','New equipment request',NEW.equipment_type,'/app/equipment'
 FROM users u WHERE u.is_archived=0 AND EXISTS(SELECT 1 FROM app_roles r WHERE r.user_id=u.id AND r.role IN ('admin','supervisor','backend')) AND EXISTS(SELECT 1 FROM user_customer_assignments a WHERE a.user_id=u.id AND a.customer_id=NEW.customer_id)
 ON CONFLICT(customer_id,recipient_id,event_key) DO NOTHING;
 ELSIF NEW.status<>OLD.status THEN
 INSERT INTO workflow_notifications(id,customer_id,recipient_id,event_key,event_type,title,body,target_path) VALUES(gen_random_uuid()::text,NEW.customer_id,NEW.user_id,'equipment-request:'||NEW.id||':'||NEW.status,'equipment_request','Equipment request '||NEW.status,NEW.review_note,'/app/profile#my-equipment') ON CONFLICT(customer_id,recipient_id,event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS equipment_request_notice ON equipment_requests;
CREATE TRIGGER equipment_request_notice AFTER INSERT OR UPDATE OF status ON equipment_requests FOR EACH ROW EXECUTE FUNCTION safeguard_equipment_request_notice();
COMMIT;
