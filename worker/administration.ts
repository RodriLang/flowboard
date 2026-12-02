import {guardedAdminBatch} from './concurrency';
import {Env,body,str,fail,json,now} from './http';
import {User} from './auth';
import {role} from './projects';
import {activity} from './collaboration';

export async function administration(r:Request,e:Env,u:User,p:string,resource:string,item?:string){
 const db=e.DB,m=r.method;
 await role(e,p,u,false,true);
 if(resource==='administration'&&m==='GET'&&!item){
  const [project,invitations,tickets]=await Promise.all([
   db.prepare('SELECT id,name,description,archived_at FROM projects WHERE id=?').bind(p).first(),
   db.prepare(`SELECT i.token_hash AS id,i.role,i.expires_at,i.used_at,i.revoked_at,i.invited_email,u.name AS accepted_by FROM invitations i LEFT JOIN users u ON u.id=i.used_by WHERE i.project_id=? ORDER BY i.expires_at DESC LIMIT 200`).bind(p).all(),
   db.prepare('SELECT id,number,title,archived_at,deleted_at FROM tickets WHERE project_id=? AND (archived_at IS NOT NULL OR deleted_at IS NOT NULL) ORDER BY COALESCE(deleted_at,archived_at) DESC LIMIT 200').bind(p).all()
  ]);return json({project,invitations:invitations.results,tickets:tickets.results,now:now()});
 }
 if(resource==='administration'&&m==='PATCH'&&!item){
  const b=await body(r);
  if(typeof b.archived==='boolean'){
   await guardedAdminBatch(e,p,u,true,'1',[],[db.prepare('UPDATE projects SET archived_at=CASE WHEN ? THEN COALESCE(archived_at,CURRENT_TIMESTAMP) ELSE NULL END WHERE id=?').bind(Number(b.archived),p),...(b.archived?[db.prepare('UPDATE invitations SET revoked_at=? WHERE project_id=? AND used_at IS NULL AND revoked_at IS NULL').bind(now(),p)]:[])]);
  }else{await role(e,p,u,true,true);await guardedAdminBatch(e,p,u,false,'1',[],[db.prepare('UPDATE projects SET name=?,description=? WHERE id=?').bind(str(b.name,100),str(b.description??'',2000,0),p)]);}
  return json({ok:true});
 }
 if(resource==='invitation-management'&&m==='DELETE'&&item){
  const result=await guardedAdminBatch(e,p,u,true,'1',[],[db.prepare('UPDATE invitations SET revoked_at=? WHERE project_id=? AND token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?').bind(now(),p,item,now())]);if(!result[1].meta.changes)return fail(409,'Invitación no disponible');return json({ok:true});
 }
 if(resource==='recovery'&&m==='POST'&&item){
  await role(e,p,u,true,true);
  const b=await body(r), action=b.action;
  if(action!=='archive'&&action!=='restore')return fail(400,'Acción inválida');
  const condition=action==='archive'?'archived_at IS NULL AND deleted_at IS NULL':'(archived_at IS NOT NULL OR deleted_at IS NOT NULL)';
  if(!await db.prepare(`SELECT id FROM tickets WHERE project_id=? AND id=? AND ${condition}`).bind(p,item).first())return fail(404,'Ticket no disponible');
  await guardedAdminBatch(e,p,u,false,`EXISTS(SELECT 1 FROM tickets WHERE project_id=? AND id=? AND ${condition})`,[p,item],[db.prepare(`UPDATE tickets SET archived_at=${action==='archive'?'CURRENT_TIMESTAMP':'NULL'},deleted_at=NULL,updated_at=CURRENT_TIMESTAMP WHERE project_id=? AND id=? AND ${condition}`).bind(p,item),activity(e,item,u,action==='archive'?'ARCHIVE':'RESTORE',action==='archive'?'Archivó el ticket':'Restauró el ticket')]);return json({ok:true});
 }
 return fail(404,'Ruta no encontrada');
}
