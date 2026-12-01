import {Env,json,fail} from './http';
import type {User} from './auth';

// Keep authorization in every read and write, including after membership revocation.
export const VISIBLE = `FROM notifications n JOIN tickets t ON t.id=n.ticket_id
 JOIN projects p ON p.id=t.project_id
 JOIN project_members m ON m.project_id=p.id AND m.user_id=n.recipient_id
 JOIN users a ON a.id=n.actor_id WHERE n.recipient_id=? AND t.archived_at IS NULL AND t.deleted_at IS NULL AND p.archived_at IS NULL`;
export const LIST_SQL = `SELECT n.id,n.kind,n.created_at,n.read_at,a.name AS actor,
 t.id AS ticket_id,t.title,t.number,p.id AS project_id,p.code AS project_code ${VISIBLE}
 ORDER BY n.created_at DESC,n.rowid DESC LIMIT 50`;
export const COUNT_SQL = `SELECT COUNT(*) AS unread ${VISIBLE} AND n.read_at IS NULL`;
export const READ_SQL = `UPDATE notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP)
 WHERE recipient_id=? AND (? IS NULL OR id=?) AND EXISTS(SELECT 1 FROM tickets t
 JOIN project_members m ON m.project_id=t.project_id AND m.user_id=notifications.recipient_id
 WHERE t.id=notifications.ticket_id)`;
export async function notifications(r:Request,e:Env,u:User,item?:string){
 if(r.method==='GET'&&!item){
  const [list,count]=await e.DB.batch([e.DB.prepare(LIST_SQL).bind(u.id),e.DB.prepare(COUNT_SQL).bind(u.id)]);
  return json({items:list.results,unread:Number((count.results[0] as {unread:number}|undefined)?.unread??0)});
 }
 if(r.method==='POST'&&item){const target=item==='read-all'?null:item;
  await e.DB.prepare(READ_SQL).bind(u.id,target,target).run();return json({ok:true});}
 return fail(404,'Ruta no encontrada');
}
// Executed in the same D1 batch as the mutation; never notify the actor.
export const ASSIGN_SQL = `INSERT INTO notifications(id,recipient_id,actor_id,ticket_id,kind)
 SELECT lower(hex(randomblob(16))),m.user_id,?,t.id,'ASSIGNED' FROM tickets t
 JOIN project_members m ON m.project_id=t.project_id AND m.user_id=t.assignee_id
 WHERE t.id=? AND t.project_id=? AND m.user_id<>?`;
export function assigned(e:Env,p:string,t:string,u:User){return e.DB.prepare(ASSIGN_SQL).bind(u.id,t,p,u.id)}
export const STATUS_SQL = `INSERT INTO notifications(id,recipient_id,actor_id,ticket_id,kind)
 SELECT lower(hex(randomblob(16))),m.user_id,?,t.id,'STATUS' FROM tickets t
 JOIN project_members m ON m.project_id=t.project_id
 WHERE t.id=? AND t.project_id=? AND t.column_id<>? AND m.user_id<>?
 AND (m.user_id=t.creator_id OR m.user_id=t.assignee_id OR EXISTS(SELECT 1 FROM ticket_followers f WHERE f.ticket_id=t.id AND f.user_id=m.user_id AND f.project_id=t.project_id))`;
export function statusChanged(e:Env,p:string,t:string,u:User,column:string){return e.DB.prepare(STATUS_SQL).bind(u.id,t,p,column,u.id)}
// Mention syntax is @email. Match whole whitespace-delimited tokens, not substrings.
export function mentionEmails(text:string):string[]{return [...new Set(text.split(/\s+/u).filter(x=>x.startsWith('@')).map(x=>x.slice(1).replace(/[.,;:!?]+$/u,'').toLowerCase()).filter(x=>/^[^@\s]+@[^@\s]+$/u.test(x)))].slice(0,50)}
export const COMMENT_SQL = `INSERT INTO notifications(id,recipient_id,actor_id,ticket_id,kind)
 SELECT lower(hex(randomblob(16))),m.user_id,?,t.id,
 CASE WHEN lower(a.email) IN (SELECT value FROM json_each(?)) THEN 'MENTION' ELSE 'COMMENT' END
 FROM tickets t JOIN project_members m ON m.project_id=t.project_id JOIN users a ON a.id=m.user_id
 WHERE t.id=? AND t.project_id=? AND m.user_id<>? AND (m.user_id=t.creator_id OR m.user_id=t.assignee_id OR EXISTS(SELECT 1 FROM ticket_followers f WHERE f.ticket_id=t.id AND f.user_id=m.user_id AND f.project_id=t.project_id)
 OR lower(a.email) IN (SELECT value FROM json_each(?)))`;
export function commented(e:Env,p:string,t:string,u:User,text:string){const emails=JSON.stringify(mentionEmails(text));return e.DB.prepare(COMMENT_SQL).bind(u.id,emails,t,p,u.id,emails)}
