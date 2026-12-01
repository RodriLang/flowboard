import {Env,body,str,choice,fail,json} from './http';
import type {User} from './auth';
import {role} from './projects';
import {guardedBatch,revision,CURRENT_TICKET} from './concurrency';
import {activity} from './collaboration';
import {statusChanged} from './notifications';
export async function workManagement(r:Request,e:Env,u:User,p:string,t?:string){
 const method=r.method;
 await role(e,p,u,method!=='GET');
 if(!t && method==='POST'){
  const b=await body(r), action=choice(b.action,['priority','assignee','column'] as const);
  if(!Array.isArray(b.tickets)||b.tickets.length<1||b.tickets.length>10)return fail(400,'Seleccioná entre 1 y 10 tickets');
  const rows=b.tickets.map(v=>{if(!v||typeof v!=='object')return fail(400,'Ticket inválido');return {id:str(v.id,100),rev:revision(v.revision)}});
  if(new Set(rows.map(x=>x.id)).size!==rows.length)return fail(400,'Tickets duplicados');
  const value=action==='priority'?choice(b.value,['LOW','MEDIUM','HIGH','URGENT'] as const):action==='assignee'&&b.value===null?null:str(b.value,100);
  const field={priority:'priority',assignee:'assignee_id',column:'column_id'}[action];
  const extra=action==='column'?' AND EXISTS(SELECT 1 FROM board_columns WHERE project_id=? AND id=?)':action==='assignee'&&value!==null?' AND EXISTS(SELECT 1 FROM project_members WHERE project_id=? AND user_id=?)':'';
  const statements:D1PreparedStatement[]=[];
  for(const row of rows){
   if(action==='column')statements.push(statusChanged(e,p,row.id,u,value!));
   if(action==='assignee'&&value!==null)statements.push(e.DB.prepare(`INSERT INTO notifications(id,recipient_id,actor_id,ticket_id,kind) SELECT lower(hex(randomblob(16))),?,?,id,'ASSIGNED' FROM tickets WHERE project_id=? AND id=? AND assignee_id IS NOT ? AND ?<>?`).bind(value,u.id,p,row.id,value,value,u.id));
   statements.push(e.DB.prepare(`UPDATE tickets SET ${field}=?,updated_at=CURRENT_TIMESTAMP${action==='column'?',position=CASE WHEN column_id<>? THEN COALESCE((SELECT MAX(position)+1 FROM tickets WHERE project_id=? AND column_id=?),0) ELSE position END':''} WHERE project_id=? AND id=?`).bind(value,...(action==='column'?[value,p,value]:[]),p,row.id));
   
   statements.push(activity(e,row.id,u,'UPDATE','Modificación masiva: '+action));
  }
  await guardedBatch(e,p,u,rows.map(()=>CURRENT_TICKET).join(' AND ')+extra,[...rows.flatMap(x=>[p,x.id,x.rev]),...(extra?[p,value]:[])],statements);
  return json({ok:true});
 }
 if(!t)return fail(404,'Ruta no encontrada');
 if(!await e.DB.prepare('SELECT id FROM tickets WHERE project_id=? AND id=? AND archived_at IS NULL AND deleted_at IS NULL').bind(p,t).first())return fail(404,'Ticket no encontrado');
 if(method==='GET'){
  const [deps,followers]=await e.DB.batch([e.DB.prepare(`SELECT d.blocker_id AS id,t.number,t.title,t.deleted_at,t.archived_at,CASE WHEN c.column_id=t.column_id THEN 1 ELSE 0 END done FROM ticket_dependencies d JOIN tickets t ON t.id=d.blocker_id LEFT JOIN project_completion c ON c.project_id=d.project_id WHERE d.project_id=? AND d.ticket_id=? ORDER BY t.number`).bind(p,t),e.DB.prepare('SELECT f.user_id AS id,u.name FROM ticket_followers f JOIN users u ON u.id=f.user_id WHERE f.project_id=? AND f.ticket_id=? ORDER BY u.name').bind(p,t)]);
  return json({dependencies:deps.results,followers:followers.results});
 }
 if(method!=='POST')return fail(404,'Ruta no encontrada');
 const b=await body(r),action=choice(b.action,['add','remove','follow','unfollow'] as const);
 const active='EXISTS(SELECT 1 FROM tickets WHERE project_id=? AND id=? AND archived_at IS NULL AND deleted_at IS NULL)';
 let statement:D1PreparedStatement;
 if(action==='add'||action==='remove'){
  const blocker=str(b.blocker,100);if(blocker===t)return fail(400,'Un ticket no puede depender de sí mismo');
  statement=action==='add'?e.DB.prepare('INSERT OR IGNORE INTO ticket_dependencies(project_id,ticket_id,blocker_id) VALUES(?,?,?)').bind(p,t,blocker):e.DB.prepare('DELETE FROM ticket_dependencies WHERE project_id=? AND ticket_id=? AND blocker_id=?').bind(p,t,blocker);
 }else statement=action==='follow'?e.DB.prepare('INSERT OR IGNORE INTO ticket_followers(project_id,ticket_id,user_id) VALUES(?,?,?)').bind(p,t,u.id):e.DB.prepare('DELETE FROM ticket_followers WHERE project_id=? AND ticket_id=? AND user_id=?').bind(p,t,u.id);
 try{await guardedBatch(e,p,u,active,[p,t],[statement,activity(e,t,u,'UPDATE',({add:'Agregó una dependencia',remove:'Quitó una dependencia',follow:'Comenzó a seguir el ticket',unfollow:'Dejó de seguir el ticket'})[action])]);}catch(err){if(String(err).includes('dependency_cycle'))return fail(409,'La dependencia generaría un ciclo');if(String(err).includes('dependency_invalid'))return fail(400,'La dependencia no está disponible en este proyecto');throw err;}
 return json({ok:true});
}
