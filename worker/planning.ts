import {guardedAdminBatch} from './concurrency';
import {guardedBatch,ACTIVE_TICKET} from './concurrency';
import {Env,body,str,choice,fail,id,json} from './http';
import {User} from './auth';
import {role} from './projects';
import {activity} from './collaboration';

type SprintStatus='PLANNED'|'ACTIVE'|'CLOSED';
function date(value:unknown):string {
 const d=str(value,10,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return fail(400,'Fecha inválida');
 const parsed=new Date(d+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==d)return fail(400,'Fecha inválida');
 return d;
}
export async function planning(r:Request,e:Env,u:User,p:string,resource?:string,item?:string){
 const db=e.DB,m=r.method;
 const run=async(statement:D1PreparedStatement,condition='1',args:(string|number|null)[]=[]) => (await guardedAdminBatch(e,p,u,false,condition,args,[statement]))[1];
 await role(e,p,u,m!=='GET',m!=='GET'&&resource!=='tickets');
 if(!resource&&m==='GET'){
  const [epics,sprints,epicLinks,sprintLinks,completion]=await Promise.all([
   db.prepare('SELECT id,name,description FROM project_epics WHERE project_id=? ORDER BY name,id').bind(p).all(),
   db.prepare('SELECT id,name,description,start_date,end_date,status FROM project_sprints WHERE project_id=? ORDER BY start_date DESC,id').bind(p).all(),
   db.prepare('SELECT ticket_id,epic_id FROM ticket_epics WHERE project_id=?').bind(p).all(),
   db.prepare('SELECT ticket_id,sprint_id FROM ticket_sprints WHERE project_id=?').bind(p).all(),
   db.prepare('SELECT column_id FROM project_completion WHERE project_id=?').bind(p).first<{column_id:string}>()
  ]);
  return json({epics:epics.results,sprints:sprints.results,epicLinks:epicLinks.results,sprintLinks:sprintLinks.results,completedColumnId:completion?.column_id??null});
 }
 if(resource==='completion'&&!item&&m==='PUT'){
  const b=await body(r),c=b.columnId===null?null:str(b.columnId,100);
  if(c===null)await run(db.prepare('DELETE FROM project_completion WHERE project_id=?').bind(p));
  else {
   const result=await run(db.prepare(`INSERT INTO project_completion(project_id,column_id) SELECT project_id,id FROM board_columns WHERE project_id=? AND id=? AND is_backlog=0 ON CONFLICT(project_id) DO UPDATE SET column_id=excluded.column_id`).bind(p,c));
   if(!result.meta.changes)return fail(400,'Seleccioná una columna de trabajo válida');
  }
  return json({ok:true});
 }
 if(resource==='tickets'&&item&&m==='PUT'){
  const b=await body(r);
  if(!await db.prepare('SELECT id FROM tickets WHERE project_id=? AND id=? AND archived_at IS NULL AND deleted_at IS NULL').bind(p,item).first())return fail(404,'Ticket no encontrado');
  const epic=b.epicId===null?null:str(b.epicId,100),sprint=b.sprintId===null?null:str(b.sprintId,100);
  const old=await db.prepare('SELECT sprint_id FROM ticket_sprints WHERE project_id=? AND ticket_id=?').bind(p,item).first<{sprint_id:string}>();
  if(epic&&!await db.prepare('SELECT id FROM project_epics WHERE project_id=? AND id=?').bind(p,epic).first())return fail(400,'Épica inválida');
  if(sprint){const s=await db.prepare('SELECT status FROM project_sprints WHERE project_id=? AND id=?').bind(p,sprint).first<{status:SprintStatus}>();if(!s||(s.status==='CLOSED'&&old?.sprint_id!==sprint))return fail(409,'Sprint inválido o cerrado');}
  const condition=ACTIVE_TICKET+(epic?' AND EXISTS(SELECT 1 FROM project_epics WHERE project_id=? AND id=?)':'')+(sprint?" AND EXISTS(SELECT 1 FROM project_sprints WHERE project_id=? AND id=? AND (status<>'CLOSED' OR EXISTS(SELECT 1 FROM ticket_sprints WHERE project_id=? AND ticket_id=? AND sprint_id=?)))":'');
  await guardedBatch(e,p,u,condition,[p,item,...(epic?[p,epic]:[]),...(sprint?[p,sprint,p,item,sprint]:[])],[
   db.prepare('DELETE FROM ticket_epics WHERE project_id=? AND ticket_id=?').bind(p,item),
   ...(epic?[db.prepare('INSERT INTO ticket_epics VALUES(?,?,?)').bind(p,item,epic)]:[]),
   db.prepare('DELETE FROM ticket_sprints WHERE project_id=? AND ticket_id=?').bind(p,item),
   ...(sprint?[db.prepare('INSERT INTO ticket_sprints VALUES(?,?,?)').bind(p,item,sprint)]:[]),
   activity(e,item,u,'PLANNING','Actualizó la épica o sprint')
  ]);
  return json({ok:true});
 }
 if(resource==='epics'||resource==='sprints'){
  const epic=resource==='epics',table=epic?'project_epics':'project_sprints',link=epic?'ticket_epics':'ticket_sprints',fk=epic?'epic_id':'sprint_id';
  if(m==='DELETE'&&item){
   const result=await run(db.prepare(`DELETE FROM ${table} WHERE project_id=? AND id=? ${epic?'':"AND status='PLANNED'"} AND NOT EXISTS(SELECT 1 FROM ${link} WHERE project_id=? AND ${fk}=?)`).bind(p,item,p,item));
   if(!result.meta.changes)return fail(409,'Solo se pueden eliminar grupos vacíos; los sprints deben estar planificados');return json({ok:true});
  }
  if((m==='POST'&&!item)||(m==='PATCH'&&item)){
   const b=await body(r),name=str(b.name,100),description=str(b.description??'',5000,0);
   if(epic){
    if(item){const result=await run(db.prepare('UPDATE project_epics SET name=?,description=? WHERE project_id=? AND id=?').bind(name,description,p,item));if(!result.meta.changes)return fail(404,'Épica no encontrada');}
    else await run(db.prepare('INSERT INTO project_epics(id,project_id,name,description) VALUES(?,?,?,?)').bind(id(),p,name,description));
   }else{
    const start=date(b.start_date),end=date(b.end_date),status=choice(b.status,['PLANNED','ACTIVE','CLOSED'] as const);
    if(end<start)return fail(400,'La fecha de fin debe ser posterior o igual a la de inicio');
    if(!item&&status!=='PLANNED')return fail(400,'Los sprints nuevos deben estar planificados');
    if(item){
     const previous=await db.prepare('SELECT status FROM project_sprints WHERE project_id=? AND id=?').bind(p,item).first<{status:SprintStatus}>();if(!previous)return fail(404,'Sprint no encontrado');
     const allowed:Record<SprintStatus,SprintStatus[]>={PLANNED:['PLANNED','ACTIVE'],ACTIVE:['ACTIVE','CLOSED'],CLOSED:['CLOSED']};
     if(!allowed[previous.status].includes(status))return fail(409,'Transición de sprint inválida');
     if(status==='ACTIVE'&&await db.prepare("SELECT id FROM project_sprints WHERE project_id=? AND status='ACTIVE' AND id<>?").bind(p,item).first())return fail(409,'Ya existe un sprint activo');
     const result=await run(db.prepare('UPDATE project_sprints SET name=?,description=?,start_date=?,end_date=?,status=? WHERE project_id=? AND id=? AND status=?').bind(name,description,start,end,status,p,item,previous.status),"(?<>'ACTIVE' OR NOT EXISTS(SELECT 1 FROM project_sprints WHERE project_id=? AND status='ACTIVE' AND id<>?))",[status,p,item]);if(!result.meta.changes)return fail(409,'El sprint cambió; actualizá la pantalla');
    }else await run(db.prepare('INSERT INTO project_sprints(id,project_id,name,description,start_date,end_date) VALUES(?,?,?,?,?,?)').bind(id(),p,name,description,start,end));
   }
   return json({ok:true},item?200:201);
  }
 }
 return fail(404,'Ruta no encontrada');
}
