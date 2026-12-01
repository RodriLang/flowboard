CREATE TABLE github_repositories (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 full_name TEXT NOT NULL COLLATE NOCASE, open_from TEXT, open_to TEXT, merge_from TEXT, merge_to TEXT,
 UNIQUE(project_id,full_name), UNIQUE(project_id,id)
);
CREATE TABLE github_deliveries (
 repository_id TEXT NOT NULL REFERENCES github_repositories(id) ON DELETE CASCADE,
 delivery_id TEXT NOT NULL, received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(repository_id,delivery_id)
);
CREATE TABLE github_ticket_links (
 repository_id TEXT NOT NULL, project_id TEXT NOT NULL, ticket_number INTEGER NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('COMMIT','PR')), external_id TEXT NOT NULL,
 title TEXT NOT NULL, branch TEXT NOT NULL, status TEXT NOT NULL, event_at TEXT NOT NULL,
 PRIMARY KEY(repository_id,ticket_number,kind,external_id),
 FOREIGN KEY(project_id,repository_id) REFERENCES github_repositories(project_id,id) ON DELETE CASCADE,
 FOREIGN KEY(project_id,ticket_number) REFERENCES tickets(project_id,number) ON DELETE CASCADE
);
CREATE INDEX github_ticket_lookup ON github_ticket_links(project_id,ticket_number,event_at);
