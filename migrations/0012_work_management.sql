ALTER TABLE tickets ADD COLUMN effort INTEGER CHECK(effort BETWEEN 0 AND 1000);
CREATE TABLE ticket_dependencies(project_id TEXT NOT NULL,ticket_id TEXT NOT NULL,blocker_id TEXT NOT NULL,PRIMARY KEY(ticket_id,blocker_id),CHECK(ticket_id<>blocker_id),FOREIGN KEY(ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,FOREIGN KEY(blocker_id) REFERENCES tickets(id) ON DELETE CASCADE);
CREATE INDEX dependencies_project ON ticket_dependencies(project_id,ticket_id);
CREATE TRIGGER dependency_validate BEFORE INSERT ON ticket_dependencies BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM tickets WHERE id=NEW.ticket_id AND project_id=NEW.project_id AND archived_at IS NULL AND deleted_at IS NULL) OR NOT EXISTS(SELECT 1 FROM tickets WHERE id=NEW.blocker_id AND project_id=NEW.project_id AND archived_at IS NULL AND deleted_at IS NULL) THEN RAISE(ABORT,'dependency_invalid') END;
 SELECT CASE WHEN EXISTS(WITH RECURSIVE ancestors(id) AS (SELECT NEW.blocker_id UNION SELECT d.blocker_id FROM ticket_dependencies d JOIN ancestors a ON d.ticket_id=a.id WHERE d.project_id=NEW.project_id) SELECT 1 FROM ancestors WHERE id=NEW.ticket_id) THEN RAISE(ABORT,'dependency_cycle') END;
END;
CREATE TABLE ticket_followers(project_id TEXT NOT NULL,ticket_id TEXT NOT NULL,user_id TEXT NOT NULL,PRIMARY KEY(ticket_id,user_id),FOREIGN KEY(project_id,user_id) REFERENCES project_members(project_id,user_id) ON DELETE CASCADE,FOREIGN KEY(ticket_id) REFERENCES tickets(id) ON DELETE CASCADE);
CREATE INDEX followers_project ON ticket_followers(project_id,user_id);
CREATE TRIGGER follower_validate BEFORE INSERT ON ticket_followers WHEN NOT EXISTS(SELECT 1 FROM tickets WHERE id=NEW.ticket_id AND project_id=NEW.project_id) BEGIN SELECT RAISE(ABORT,'follower_invalid'); END;
DROP TRIGGER ticket_revision_after_update;
CREATE TRIGGER ticket_revision_after_update AFTER UPDATE ON tickets
WHEN NEW.revision=OLD.revision AND (
 NEW.effort IS NOT OLD.effort OR NEW.title IS NOT OLD.title OR NEW.description IS NOT OLD.description OR
 NEW.type IS NOT OLD.type OR NEW.priority IS NOT OLD.priority OR
 NEW.column_id IS NOT OLD.column_id OR NEW.assignee_id IS NOT OLD.assignee_id OR
 NEW.due_date IS NOT OLD.due_date OR NEW.position IS NOT OLD.position OR
 NEW.archived_at IS NOT OLD.archived_at OR NEW.deleted_at IS NOT OLD.deleted_at)
BEGIN
 UPDATE tickets SET revision=OLD.revision+1 WHERE id=OLD.id;
END;
