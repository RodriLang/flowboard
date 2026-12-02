-- All reservations count, including PENDING and DELETING. D1 serializes writes.
ALTER TABLE global_settings ADD COLUMN project_attachment_limit INTEGER NOT NULL DEFAULT 524288000 CHECK(project_attachment_limit BETWEEN 1048576 AND 1099511627776);
ALTER TABLE global_settings ADD COLUMN global_attachment_limit INTEGER NOT NULL DEFAULT 5368709120 CHECK(global_attachment_limit BETWEEN 1048576 AND 1099511627776);
CREATE INDEX attachment_maintenance ON ticket_attachments(status,created_at,id);
CREATE INDEX tickets_project_storage ON tickets(project_id,id);
CREATE TRIGGER attachment_quota BEFORE INSERT ON ticket_attachments BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM users WHERE id=NEW.uploader_id AND disabled_at IS NULL) THEN RAISE(ABORT,'attachment_access') END;
 SELECT CASE WHEN NEW.size + (SELECT COALESCE(SUM(a.size),0) FROM ticket_attachments a JOIN tickets t ON t.id=a.ticket_id WHERE t.project_id=(SELECT project_id FROM tickets WHERE id=NEW.ticket_id)) > (SELECT project_attachment_limit FROM global_settings WHERE id=1) THEN RAISE(ABORT,'attachment_project_quota') END;
 SELECT CASE WHEN NEW.size + (SELECT COALESCE(SUM(size),0) FROM ticket_attachments) > (SELECT global_attachment_limit FROM global_settings WHERE id=1) THEN RAISE(ABORT,'attachment_global_quota') END;
END;
