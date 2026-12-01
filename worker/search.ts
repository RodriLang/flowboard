import {Env,json,str} from './http';
import {User} from './auth';
export const SEARCH_SQL = `SELECT t.id,t.number,t.title,t.type,t.priority,t.due_date,p.id project_id,p.name project_name,p.code project_code,c.name column_name,c.color column_color,c.is_backlog
 FROM tickets t JOIN project_members m ON m.project_id=t.project_id AND m.user_id=? JOIN projects p ON p.id=t.project_id JOIN board_columns c ON c.project_id=p.id AND c.id=t.column_id
 WHERE t.archived_at IS NULL AND t.deleted_at IS NULL AND p.archived_at IS NULL AND (instr(lower(t.title),?)>0 OR instr(lower(t.description),?)>0 OR instr(lower(p.code||'-'||t.number),?)>0) ORDER BY t.updated_at DESC,t.id LIMIT 51`;
export async function search(r:Request,e:Env,u:User){const q=str(new URL(r.url).searchParams.get('q')??'',120,2).toLowerCase();const rows=(await e.DB.prepare(SEARCH_SQL).bind(u.id,q,q,q).all()).results;return json({tickets:rows.slice(0,50),truncated:rows.length>50})}
