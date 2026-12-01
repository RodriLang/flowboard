import {Env,json} from './http';
import {User} from './auth';
export const MY_TASKS_SQL = `SELECT t.id,t.number,t.title,t.type,t.priority,t.due_date,
 p.id project_id,p.name project_name,p.code project_code,c.name column_name,c.color column_color,c.is_backlog
 FROM tickets t JOIN project_members m ON m.project_id=t.project_id AND m.user_id=?
 JOIN projects p ON p.id=t.project_id JOIN board_columns c ON c.project_id=p.id AND c.id=t.column_id
 WHERE t.assignee_id=? AND t.archived_at IS NULL AND t.deleted_at IS NULL AND p.archived_at IS NULL ORDER BY p.name,p.id,c.position,t.position,t.id`;
export async function myTasks(e:Env,u:User){
 const result=await e.DB.prepare(MY_TASKS_SQL).bind(u.id,u.id).all();
 return json({tickets:result.results});
}
