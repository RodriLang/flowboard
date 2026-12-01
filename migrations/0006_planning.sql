CREATE TABLE project_epics (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100), description TEXT NOT NULL DEFAULT '',
 UNIQUE(project_id,id)
);
CREATE TABLE project_sprints (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100), description TEXT NOT NULL DEFAULT '',
 start_date TEXT NOT NULL, end_date TEXT NOT NULL CHECK(end_date>=start_date),
 status TEXT NOT NULL DEFAULT 'PLANNED' CHECK(status IN ('PLANNED','ACTIVE','CLOSED')),
 UNIQUE(project_id,id)
);
CREATE UNIQUE INDEX one_active_sprint ON project_sprints(project_id) WHERE status='ACTIVE';
CREATE TABLE ticket_epics (
 project_id TEXT NOT NULL, ticket_id TEXT PRIMARY KEY, epic_id TEXT NOT NULL,
 FOREIGN KEY(project_id,ticket_id) REFERENCES tickets(project_id,id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,epic_id) REFERENCES project_epics(project_id,id) ON DELETE CASCADE
);
CREATE INDEX ticket_epics_group ON ticket_epics(project_id,epic_id);
CREATE TABLE ticket_sprints (
 project_id TEXT NOT NULL, ticket_id TEXT PRIMARY KEY, sprint_id TEXT NOT NULL,
 FOREIGN KEY(project_id,ticket_id) REFERENCES tickets(project_id,id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,sprint_id) REFERENCES project_sprints(project_id,id) ON DELETE CASCADE
);
CREATE INDEX ticket_sprints_group ON ticket_sprints(project_id,sprint_id);
CREATE TABLE project_completion (
 project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE, column_id TEXT NOT NULL,
 FOREIGN KEY(project_id,column_id) REFERENCES board_columns(project_id,id) ON DELETE CASCADE
);
-- Only infer an unambiguous, non-backlog column with the original default name.
INSERT INTO project_completion(project_id,column_id)
SELECT project_id,MIN(id) FROM board_columns WHERE is_backlog=0 AND lower(trim(name))='finalizado' GROUP BY project_id HAVING COUNT(*)=1;
CREATE TRIGGER clear_completion_on_backlog AFTER UPDATE OF is_backlog ON board_columns
 WHEN NEW.is_backlog=1 BEGIN DELETE FROM project_completion WHERE project_id=NEW.project_id AND column_id=NEW.id; END;
