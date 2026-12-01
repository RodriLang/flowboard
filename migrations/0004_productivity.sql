ALTER TABLE board_columns ADD COLUMN is_backlog INTEGER NOT NULL DEFAULT 0 CHECK(is_backlog IN (0,1));
UPDATE board_columns SET is_backlog=1 WHERE id IN (
 SELECT c.id FROM board_columns c WHERE lower(trim(c.name))='backlog'
 AND c.position=(SELECT MIN(b.position) FROM board_columns b WHERE b.project_id=c.project_id AND lower(trim(b.name))='backlog')
) AND EXISTS(SELECT 1 FROM board_columns b WHERE b.project_id=board_columns.project_id AND b.id<>board_columns.id);
CREATE UNIQUE INDEX one_backlog_per_project ON board_columns(project_id) WHERE is_backlog=1;
CREATE INDEX tickets_assignee ON tickets(assignee_id,project_id);
