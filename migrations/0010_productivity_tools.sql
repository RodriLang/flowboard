CREATE TABLE project_templates (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK(type IN ('STORY','TASK','BUG','IMPROVEMENT')),
 description TEXT NOT NULL CHECK(length(description)<=12000),
 PRIMARY KEY(project_id,type)
);
