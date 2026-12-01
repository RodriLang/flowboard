ALTER TABLE tickets ADD COLUMN due_date TEXT;
CREATE TABLE ticket_comments (
 id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE ticket_subtasks (
 id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 title TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0,1)),
 position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE ticket_activity (
 id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX ticket_comments_order ON ticket_comments(ticket_id,created_at,id);
CREATE INDEX ticket_subtasks_order ON ticket_subtasks(ticket_id,position,id);
CREATE INDEX ticket_activity_order ON ticket_activity(ticket_id,created_at,id);
