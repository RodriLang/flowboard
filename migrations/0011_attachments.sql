CREATE TABLE ticket_attachments (
 id TEXT PRIMARY KEY,
 ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE RESTRICT,
 uploader_id TEXT NOT NULL REFERENCES users(id),
 filename TEXT NOT NULL CHECK(length(filename) BETWEEN 1 AND 180),
 media_type TEXT NOT NULL CHECK(media_type IN ('image/png','image/jpeg','image/webp','image/gif','application/pdf','text/plain')),
 size INTEGER NOT NULL CHECK(size BETWEEN 1 AND 5242880),
 status TEXT NOT NULL CHECK(status IN ('PENDING','READY','DELETING')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX ticket_attachments_ticket ON ticket_attachments(ticket_id,status);
