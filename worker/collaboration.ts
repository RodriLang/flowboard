import {guardedBatch,ACTIVE_TICKET} from './concurrency';
import {commented} from './notifications';
import {Env,body,str,fail,id,json} from './http';
import {User} from './auth';
import {role} from './projects';

export function activity(e:Env,t:string,u:User,action:string,detail='') {
 return e.DB.prepare('INSERT INTO ticket_activity(id,ticket_id,actor_id,action,detail) VALUES(?,?,?,?,?)').bind(id(),t,u.id,action,detail);
}
export async function collaboration(r:Request,e:Env,u:User,p:string,t:string,resource:string,item?:string) {
 const method=r.method;
 await role(e,p,u,method!=='GET');
 if(!await e.DB.prepare('SELECT id FROM tickets WHERE project_id=? AND id=? AND archived_at IS NULL AND deleted_at IS NULL').bind(p,t).first()) return fail(404,'Ticket no encontrado');
 if(method==='GET'&&resource==='detail'&&!item){
  const [comments,subtasks,history]=await Promise.all([
   e.DB.prepare('SELECT c.id,c.body,c.created_at,u.name AS author FROM ticket_comments c JOIN users u ON u.id=c.author_id WHERE c.ticket_id=? ORDER BY c.created_at,c.id').bind(t).all(),
   e.DB.prepare('SELECT id,title,completed FROM ticket_subtasks WHERE ticket_id=? ORDER BY position,id').bind(t).all(),
   e.DB.prepare('SELECT a.id,a.action,a.detail,a.created_at,u.name AS actor FROM ticket_activity a JOIN users u ON u.id=a.actor_id WHERE a.ticket_id=? ORDER BY a.created_at DESC,a.rowid DESC LIMIT 200').bind(t).all()
  ]);
  return json({comments:comments.results,subtasks:subtasks.results,activity:history.results});
 }
 if(method==='POST'&&resource==='comments'&&!item){
  const text=str((await body(r)).body,4000);
  await guardedBatch(e,p,u,ACTIVE_TICKET,[p,t],[e.DB.prepare('INSERT INTO ticket_comments(id,ticket_id,author_id,body) VALUES(?,?,?,?)').bind(id(),t,u.id,text),activity(e,t,u,'COMMENT','Agregó un comentario'),commented(e,p,t,u,text)]);
  return json({ok:true},201);
 }
 if(method==='POST'&&resource==='subtasks'&&!item){
  const title=str((await body(r)).title,180);
  await guardedBatch(e,p,u,ACTIVE_TICKET,[p,t],[e.DB.prepare('INSERT INTO ticket_subtasks(id,ticket_id,title,position) VALUES(?,?,?,COALESCE((SELECT MAX(position)+1 FROM ticket_subtasks WHERE ticket_id=?),0))').bind(id(),t,title,t),activity(e,t,u,'SUBTASK','Agregó: '+title)]);
  return json({ok:true},201);
 }
 if(resource==='subtasks'&&item&&(method==='PATCH'||method==='DELETE')){
  const sub=await e.DB.prepare('SELECT title,completed FROM ticket_subtasks WHERE ticket_id=? AND id=?').bind(t,item).first<{title:string;completed:number}>();
  if(!sub)return fail(404,'Subtarea no encontrada');
  if(method==='DELETE') await guardedBatch(e,p,u,ACTIVE_TICKET+' AND EXISTS(SELECT 1 FROM ticket_subtasks WHERE ticket_id=? AND id=? AND completed=?)',[p,t,t,item,sub.completed],[e.DB.prepare('DELETE FROM ticket_subtasks WHERE ticket_id=? AND id=?').bind(t,item),activity(e,t,u,'SUBTASK','Eliminó: '+sub.title)]);
  else {
   const b=await body(r); if(typeof b.completed!=='boolean')return fail(400,'Estado inválido');
   await guardedBatch(e,p,u,ACTIVE_TICKET+' AND EXISTS(SELECT 1 FROM ticket_subtasks WHERE ticket_id=? AND id=? AND completed=?)',[p,t,t,item,sub.completed],[e.DB.prepare('UPDATE ticket_subtasks SET completed=? WHERE ticket_id=? AND id=?').bind(Number(b.completed),t,item),activity(e,t,u,'SUBTASK',(b.completed?'Completó: ':'Reabrió: ')+sub.title)]);
  }
  return json({ok:true});
 }
 return fail(404,'Ruta no encontrada');
}
