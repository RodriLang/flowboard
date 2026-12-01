ALTER TABLE tickets ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
-- Includes automatic moves from GitHub, archive and restore.
CREATE TRIGGER ticket_revision_after_update AFTER UPDATE ON tickets
WHEN NEW.revision=OLD.revision AND (
 NEW.title IS NOT OLD.title OR NEW.description IS NOT OLD.description OR
 NEW.type IS NOT OLD.type OR NEW.priority IS NOT OLD.priority OR
 NEW.column_id IS NOT OLD.column_id OR NEW.assignee_id IS NOT OLD.assignee_id OR
 NEW.due_date IS NOT OLD.due_date OR NEW.position IS NOT OLD.position OR
 NEW.archived_at IS NOT OLD.archived_at OR NEW.deleted_at IS NOT OLD.deleted_at)
BEGIN
 UPDATE tickets SET revision=OLD.revision+1 WHERE id=OLD.id;
END;
-- A failed assertion rolls back the entire D1 batch, including audit and notifications.
CREATE TABLE mutation_guards(id TEXT PRIMARY KEY, valid INTEGER NOT NULL CONSTRAINT mutation_conflict CHECK(valid=1));
CREATE INDEX sessions_user ON sessions(user_id);
