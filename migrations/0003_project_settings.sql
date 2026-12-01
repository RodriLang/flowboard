CREATE UNIQUE INDEX tickets_project_id ON tickets(project_id,id);
CREATE TABLE project_labels(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL COLLATE NOCASE, color TEXT NOT NULL, UNIQUE(project_id,name), UNIQUE(project_id,id));
CREATE TABLE ticket_labels(project_id TEXT NOT NULL, ticket_id TEXT NOT NULL, label_id TEXT NOT NULL, PRIMARY KEY(ticket_id,label_id), FOREIGN KEY(project_id,ticket_id) REFERENCES tickets(project_id,id) ON DELETE CASCADE, FOREIGN KEY(project_id,label_id) REFERENCES project_labels(project_id,id) ON DELETE CASCADE);
CREATE INDEX ticket_labels_project ON ticket_labels(project_id);
