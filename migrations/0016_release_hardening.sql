CREATE TABLE request_limits (scope TEXT NOT NULL, subject TEXT NOT NULL, window_start INTEGER NOT NULL, hits INTEGER NOT NULL CHECK(hits>0), PRIMARY KEY(scope,subject,window_start));
CREATE INDEX request_limits_expiry ON request_limits(window_start);
