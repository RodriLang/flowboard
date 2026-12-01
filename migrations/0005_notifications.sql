CREATE TABLE notifications (
 id TEXT PRIMARY KEY,
 recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id),
 ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('ASSIGNED','COMMENT','MENTION','STATUS')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 read_at TEXT
);
CREATE INDEX notifications_recipient_read ON notifications(recipient_id,read_at,created_at DESC);
CREATE INDEX notifications_ticket ON notifications(ticket_id);
