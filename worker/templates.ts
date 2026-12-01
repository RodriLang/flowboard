import {Env,json,body,str,choice,fail} from './http';
import {User} from './auth';
import {role} from './projects';
import {guardedBatch} from './concurrency';
export async function templates(r:Request,e:Env,u:User,p:string){
 await role(e,p,u,r.method!=='GET',r.method!=='GET');
 if(r.method==='GET')return json({templates:(await e.DB.prepare('SELECT type,description FROM project_templates WHERE project_id=? ORDER BY type').bind(p).all()).results});
 if(r.method!=='PUT')return fail(405,'Método no permitido');
 const b=await body(r),type=choice(b.type,['STORY','TASK','BUG','IMPROVEMENT'] as const),description=str(b.description,12000,0);
 await guardedBatch(e,p,u,"EXISTS(SELECT 1 FROM project_members WHERE project_id=? AND user_id=? AND role='ADMIN')",[p,u.id],[e.DB.prepare('INSERT INTO project_templates(project_id,type,description) VALUES(?,?,?) ON CONFLICT(project_id,type) DO UPDATE SET description=excluded.description').bind(p,type,description)]);
 return json({ok:true});
}
