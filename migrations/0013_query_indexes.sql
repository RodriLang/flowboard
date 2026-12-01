-- Partial indexes for active board and reverse dependency lookups.
CREATE INDEX IF NOT EXISTS tickets_active_board ON tickets(project_id,position,id) WHERE archived_at IS NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS tickets_active_assignee ON tickets(assignee_id,project_id) WHERE archived_at IS NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS dependencies_blocker ON ticket_dependencies(blocker_id);
