import {hash,now,json} from './http';
import type {Env} from './http';
export const LIMIT_SQL=`INSERT INTO request_limits(scope,subject,window_start,hits) VALUES(?,?,?,1) ON CONFLICT(scope,subject,window_start) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits`;
export function ratePolicy(path:string,method:string):{scope:string;limit:number}|null {
 if(method==='GET'&&path==='/api/auth/google')return {scope:'oauth',limit:10};
 if(['GET','HEAD','OPTIONS'].includes(method))return null;
 if(method==='POST'&&/\/attachments$/.test(path))return {scope:'upload',limit:10};
 if(method==='POST'&&(/\/invitations$/.test(path)||path==='/api/invitations/accept'))return {scope:'invite',limit:10};
 return {scope:'write',limit:60};
}
export async function rateLimit(e:Env,scope:string,subject:string,limit:number):Promise<Response|null>{
 const ts=now(),window=Math.floor(ts/60)*60;
 const row=await e.DB.prepare(LIMIT_SQL).bind(scope,await hash(subject),window,limit).first<{hits:number}>();
 if(row)return null;
 const response=json({error:'Demasiadas solicitudes. Intentá nuevamente en unos segundos.'},429);
 response.headers.set('Retry-After',String(window+60-ts));return response;
}
export async function expireLimits(e:Env){await e.DB.prepare('DELETE FROM request_limits WHERE rowid IN (SELECT rowid FROM request_limits WHERE window_start<? ORDER BY window_start LIMIT 1000)').bind(now()-3600).run()}
