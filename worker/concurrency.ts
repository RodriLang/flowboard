import {Env,fail,id} from './http';
import type {User} from './auth';

export function revision(value:unknown):number {
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1)return fail(400,'Revisión inválida. Actualizá la aplicación.');
 return value;
}
export const WRITE_ALLOWED=`EXISTS(SELECT 1 FROM project_members m JOIN projects p ON p.id=m.project_id JOIN users u ON u.id=m.user_id WHERE u.disabled_at IS NULL AND m.project_id=? AND m.user_id=? AND m.role IN ('ADMIN','MEMBER') AND p.archived_at IS NULL)`;
export const ACTIVE_TICKET=`EXISTS(SELECT 1 FROM tickets WHERE project_id=? AND id=? AND archived_at IS NULL AND deleted_at IS NULL)`;
export const CURRENT_TICKET=`EXISTS(SELECT 1 FROM tickets WHERE project_id=? AND id=? AND revision=? AND archived_at IS NULL AND deleted_at IS NULL)`;
export async function guardedBatch(e:Env,p:string,u:User,condition:string,args:(string|number|null)[],statements:D1PreparedStatement[]){
 const key=id();
 try{
  return await e.DB.batch([
   e.DB.prepare(`INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN ${WRITE_ALLOWED} AND (${condition}) THEN 1 ELSE 0 END`).bind(key,p,u.id,...args),
   ...statements,
   e.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(key)
  ]);
 }catch(error){
  if(String(error).includes('mutation_conflict'))return fail(409,'El ticket o tus permisos cambiaron. Actualizá antes de volver a guardar.');
  throw error;
 }
}

// Administrative actions can intentionally operate on archived projects.
export async function guardedAdminBatch(e:Env,p:string,u:User,allowArchived:boolean,condition:string,args:(string|number|null)[],statements:D1PreparedStatement[]){
 const key=id();
 const allowed=`EXISTS(SELECT 1 FROM project_members m JOIN projects p ON p.id=m.project_id JOIN users u ON u.id=m.user_id WHERE m.project_id=? AND m.user_id=? AND m.role='ADMIN' AND u.disabled_at IS NULL ${allowArchived?'':'AND p.archived_at IS NULL'})`;
 try{return await e.DB.batch([e.DB.prepare(`INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN ${allowed} AND (${condition}) THEN 1 ELSE 0 END`).bind(key,p,u.id,...args),...statements,e.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(key)]);}catch(err){if(String(err).includes('mutation_conflict'))return fail(409,'El acceso o el estado del proyecto cambió');throw err;}
}
