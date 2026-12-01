import {guardedBatch,ACTIVE_TICKET} from './concurrency';
import {Env,body,str,choice,fail,id,json} from './http';
import {User} from './auth';
import {role} from './projects';
import {activity} from './collaboration';

function color(v:unknown){const c=str(v,7,7);if(!/^#[0-9a-f]{6}$/i.test(c))return fail(400,'Color inválido');return c;}
export async function settings(r:Request,e:Env,u:User,p:string,resource:string,item?:string){
 const db=e.DB,m=r.method;
 await role(e,p,u,true,true);
 if(resource==='columns'){
  if(m==='POST'&&!item){const b=await body(r);await db.prepare('INSERT INTO board_columns(id,project_id,name,color,position) VALUES(?,?,?,?,(SELECT COALESCE(MAX(position)+1,0) FROM board_columns WHERE project_id=?))').bind(id(),p,str(b.name,60),color(b.color),p).run();return json({ok:true},201);}
  if(item){const c=await db.prepare('SELECT position FROM board_columns WHERE project_id=? AND id=?').bind(p,item).first<{position:number}>();if(!c)return fail(404,'Columna no encontrada');
   if(m==='PATCH'){const b=await body(r);if(b.backlog!==undefined){if(typeof b.backlog!=='boolean')return fail(400,'Backlog inválido');if(b.backlog){const count=await db.prepare('SELECT COUNT(*) n FROM board_columns WHERE project_id=?').bind(p).first<{n:number}>();if((count?.n??0)<2)return fail(409,'Debe quedar una columna de trabajo');}await db.batch([db.prepare('UPDATE board_columns SET is_backlog=0 WHERE project_id=? AND (is_backlog=1 AND ?=1 OR id=?)').bind(p,b.backlog?1:0,item),...(b.backlog?[db.prepare('UPDATE board_columns SET is_backlog=1 WHERE project_id=? AND id=?').bind(p,item)]:[])]);}else if(b.direction!==undefined){const direction=choice(b.direction,['up','down'] as const);const other=await db.prepare(`SELECT id,position FROM board_columns WHERE project_id=? AND position ${direction==='up'?'<':'>'} ? ORDER BY position ${direction==='up'?'DESC':'ASC'} LIMIT 1`).bind(p,c.position).first<{id:string;position:number}>();if(other){await db.batch([db.prepare('UPDATE board_columns SET position=-1-position WHERE project_id=? AND id=?').bind(p,item),db.prepare('UPDATE board_columns SET position=? WHERE project_id=? AND id=?').bind(c.position,p,other.id),db.prepare('UPDATE board_columns SET position=? WHERE project_id=? AND id=?').bind(other.position,p,item)]);} }else await db.prepare('UPDATE board_columns SET name=?,color=? WHERE project_id=? AND id=?').bind(str(b.name,60),color(b.color),p,item).run();return json({ok:true});}
   if(m==='DELETE'){const result=await db.prepare('DELETE FROM board_columns WHERE project_id=? AND id=? AND (SELECT COUNT(*) FROM board_columns WHERE project_id=?)>1 AND NOT EXISTS(SELECT 1 FROM tickets WHERE project_id=? AND column_id=?) AND (is_backlog=1 OR EXISTS(SELECT 1 FROM board_columns b WHERE b.project_id=board_columns.project_id AND b.id<>board_columns.id AND b.is_backlog=0))').bind(p,item,p,p,item).run();if(!result.meta.changes)return fail(409,'La columna debe estar vacía y debe quedar al menos una columna');return json({ok:true});}
  }
 }
 if(resource==='labels'){
  if((m==='POST'&&!item)||(m==='PATCH'&&item)){const b=await body(r),name=str(b.name,40),c=color(b.color);if(await db.prepare('SELECT id FROM project_labels WHERE project_id=? AND name=? AND id<>?').bind(p,name,item??'').first())return fail(409,'Ya existe una etiqueta con ese nombre');if(item){const result=await db.prepare('UPDATE project_labels SET name=?,color=? WHERE project_id=? AND id=?').bind(name,c,p,item).run();if(!result.meta.changes)return fail(404,'Etiqueta no encontrada');}else await db.prepare('INSERT INTO project_labels VALUES(?,?,?,?)').bind(id(),p,name,c).run();return json({ok:true});}
  if(m==='DELETE'&&item){await db.prepare('DELETE FROM project_labels WHERE project_id=? AND id=?').bind(p,item).run();return json({ok:true});}
 }
 if(resource==='members'&&item&&(m==='PATCH'||m==='DELETE')){
  if(item===u.id)return fail(400,'No podés modificar tu propia membresía');
  const member=await db.prepare('SELECT role FROM project_members WHERE project_id=? AND user_id=?').bind(p,item).first();if(!member)return fail(404,'Integrante no encontrado');
  if(m==='PATCH'){const b=await body(r),rr=choice(b.role,['ADMIN','MEMBER','VIEWER'] as const);await db.prepare('UPDATE project_members SET role=? WHERE project_id=? AND user_id=? AND (role<>\'ADMIN\' OR ?=\'ADMIN\' OR (SELECT COUNT(*) FROM project_members WHERE project_id=? AND role=\'ADMIN\')>1)').bind(rr,p,item,rr,p).run();}
  else {const result=await db.prepare("DELETE FROM project_members WHERE project_id=? AND user_id=? AND (role<>'ADMIN' OR (SELECT COUNT(*) FROM project_members WHERE project_id=? AND role='ADMIN')>1) AND NOT EXISTS(SELECT 1 FROM tickets WHERE project_id=? AND assignee_id=?)").bind(p,item,p,p,item).run();if(!result.meta.changes)return fail(409,'Reasigná los tickets del integrante antes de quitarlo');}
  return json({ok:true});
 }
 return fail(404,'Ruta no encontrada');
}
export async function setTicketLabels(r:Request,e:Env,u:User,p:string,t:string){await role(e,p,u,true);const db=e.DB,b=await body(r);if(!Array.isArray(b.labels)||b.labels.length>50||b.labels.some(x=>typeof x!=='string'))return fail(400,'Etiquetas inválidas');const labels=[...new Set(b.labels as string[])];if(!await db.prepare('SELECT id FROM tickets WHERE project_id=? AND id=? AND archived_at IS NULL AND deleted_at IS NULL').bind(p,t).first())return fail(404,'Ticket no encontrado');if(labels.length){const found=await db.prepare(`SELECT COUNT(*) n FROM project_labels WHERE project_id=? AND id IN (${labels.map(()=>'?').join(',')})`).bind(p,...labels).first<{n:number}>();if(found?.n!==labels.length)return fail(400,'Etiqueta inválida');}const condition=ACTIVE_TICKET+(labels.length?` AND (SELECT COUNT(*) FROM project_labels WHERE project_id=? AND id IN (${labels.map(()=>'?').join(',')}))=?`:'');await guardedBatch(e,p,u,condition,[p,t,...(labels.length?[p,...labels,labels.length]:[])],[db.prepare('DELETE FROM ticket_labels WHERE project_id=? AND ticket_id=?').bind(p,t),...labels.map(l=>db.prepare('INSERT INTO ticket_labels VALUES(?,?,?)').bind(p,t,l)),activity(e,t,u,'LABELS','Actualizó las etiquetas')]);return json({ok:true});}
