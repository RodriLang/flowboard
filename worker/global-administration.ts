import {storageDiagnostics} from './storage-diagnostics';
import {rateLimit} from './rate-limit';
import {Env,body,choice,fail,id,json,str} from './http';
import type {User} from './auth';
export const GLOBAL_ADMIN_ALLOWED = `EXISTS(SELECT 1 FROM users WHERE id=? AND global_role='SUPER_ADMIN' AND disabled_at IS NULL)`;
export const ADMIN_TARGET_ALLOWED = `EXISTS(SELECT 1 FROM users WHERE id=? AND global_role='USER')`;
export async function globalAdministration(r:Request,e:Env,u:User){
 if(!await e.DB.prepare(`SELECT 1 WHERE ${GLOBAL_ADMIN_ALLOWED}`).bind(u.id).first())return fail(403,'No tenés permisos de administración global');
 if(new URL(r.url).pathname.endsWith('/storage-diagnostics')){if(r.method!=='GET')return fail(405,'Método no permitido');const limited=await rateLimit(e,'diagnostics',u.id,10);return limited??await storageDiagnostics(r,e);}
 if(new URL(r.url).pathname.endsWith('/health')){if(r.method!=='GET')return fail(405,'Método no permitido');const limited=await rateLimit(e,'diagnostics',u.id,10);if(limited)return limited;const [d1,r2]=await Promise.all([e.DB.prepare('SELECT 1 FROM global_settings WHERE id=1').first().then(v=>!!v,()=>false),e.ATTACHMENTS?e.ATTACHMENTS.list({limit:1}).then(()=>true,()=>false):Promise.resolve(null)]);return json({api:true,d1,r2});}
 if(r.method==='GET'){
  const q=new URL(r.url).searchParams,section=q.get('section')??'users',offset=Number(q.get('offset')??0);
  if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)return fail(400,'Página inválida');
  const queries:Record<string,string>={users:'SELECT id,email,name,global_role,disabled_at,created_at FROM users ORDER BY created_at DESC,id',workspaces:'SELECT w.id,w.name,u.email owner_email,(SELECT COUNT(*) FROM projects p WHERE p.workspace_id=w.id) project_count FROM workspaces w JOIN users u ON u.id=w.owner_id ORDER BY w.name,w.id',projects:'SELECT p.id,p.name,p.code,w.name workspace_name,p.archived_at,(SELECT COALESCE(SUM(a.size),0) FROM ticket_attachments a JOIN tickets t ON t.id=a.ticket_id WHERE t.project_id=p.id) attachment_bytes FROM projects p JOIN workspaces w ON w.id=p.workspace_id ORDER BY w.name,p.name,p.id',audit:'SELECT a.id,u.email actor,a.action,a.target_id,a.created_at FROM global_admin_audit a JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC,a.id'};
  if(!Object.hasOwn(queries,section))return fail(400,'Sección inválida');
  const [items,settings,counts]=await Promise.all([e.DB.prepare(queries[section]+' LIMIT 51 OFFSET ?').bind(offset).all(),e.DB.prepare('SELECT workspace_creation,project_attachment_limit,global_attachment_limit FROM global_settings WHERE id=1').first(),e.DB.prepare(`SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM workspaces) workspaces,(SELECT COUNT(*) FROM projects) projects,(SELECT COALESCE(SUM(size),0) FROM ticket_attachments) attachment_bytes,(SELECT COUNT(*) FROM ticket_attachments WHERE status='PENDING' AND created_at < datetime('now','-1 hour')) stale_pending,(SELECT COUNT(*) FROM ticket_attachments WHERE status='DELETING') deleting`).first()]);
  return json({items:items.results.slice(0,50),hasMore:items.results.length>50,settings,counts,registrationMode:e.REGISTRATION_MODE??'OPEN'});
 }
 if(r.method!=='POST')return fail(405,'Método no permitido');
 const b=await body(r),action=choice(b.action,['disable','enable','revoke_sessions','workspace_policy','storage_policy'] as const),key=id();
 const target=(action==='workspace_policy'||action==='storage_policy')?null:str(b.userId,100);
 const policy=action==='workspace_policy'?choice(b.value,['ALL','SUPER_ADMIN'] as const):null;
 const projectLimit=b.projectLimit,globalLimit=b.globalLimit;
 if(action==='storage_policy'&&(typeof projectLimit!=='number'||typeof globalLimit!=='number'||!Number.isSafeInteger(projectLimit)||!Number.isSafeInteger(globalLimit)||projectLimit<1048576||globalLimit<projectLimit||globalLimit>1099511627776))return fail(400,'Cuotas inválidas');
 if(target===u.id)return fail(400,'No podés realizar esta acción sobre tu propia cuenta');
 const guard=e.DB.prepare(`INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN ${GLOBAL_ADMIN_ALLOWED}${target?' AND '+ADMIN_TARGET_ALLOWED:''} THEN 1 ELSE 0 END`).bind(key,u.id,...(target?[target]:[]));
 const change=action==='storage_policy'?e.DB.prepare('UPDATE global_settings SET project_attachment_limit=?,global_attachment_limit=? WHERE id=1').bind(projectLimit,globalLimit):action==='workspace_policy'?e.DB.prepare('UPDATE global_settings SET workspace_creation=? WHERE id=1').bind(policy):action==='revoke_sessions'?e.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(target):e.DB.prepare(`UPDATE users SET disabled_at=${action==='disable'?'COALESCE(disabled_at,CURRENT_TIMESTAMP)':'NULL'} WHERE id=?`).bind(target);
 try{await e.DB.batch([guard,change,e.DB.prepare('INSERT INTO global_admin_audit(id,actor_id,action,target_id) VALUES(?,?,?,?)').bind(id(),u.id,policy?'workspace_policy:'+policy:action==='storage_policy'?`storage_policy:${projectLimit}:${globalLimit}`:action,target),e.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(key)]);}catch(err){if(String(err).includes('mutation_conflict'))return fail(409,'Los permisos o la cuenta cambiaron; actualizá la página');throw err;}
 return json({ok:true});
}
