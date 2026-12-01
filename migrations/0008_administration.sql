ALTER TABLE projects ADD COLUMN description TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN archived_at TEXT;
ALTER TABLE tickets ADD COLUMN archived_at TEXT;
ALTER TABLE tickets ADD COLUMN deleted_at TEXT;
ALTER TABLE invitations ADD COLUMN used_by TEXT REFERENCES users(id);
ALTER TABLE invitations ADD COLUMN invited_email TEXT;
CREATE INDEX tickets_recovery ON tickets(project_id,deleted_at,archived_at);
CREATE INDEX invitations_project ON invitations(project_id,expires_at);
