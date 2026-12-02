import {fail,json} from './http';
import type {Env} from './http';
export const PAGE_SIZE=20;
export async function storageDiagnostics(r:Request,e:Env){
 const bucket=e.ATTACHMENTS;if(!bucket)return fail(503,'Almacenamiento no configurado');
 const q=new URL(r.url).searchParams,direction=q.get('direction')??'r2',cursor=q.get('cursor')??'';
 if(cursor.length>2048||!['r2','d1'].includes(direction))return fail(400,'Consulta inválida');
 if(direction==='r2'){
  const page=await bucket.list({prefix:'tickets/',limit:PAGE_SIZE,...(cursor?{cursor}:{})});
  const items=await Promise.all(page.objects.map(async o=>{
   const match=/^tickets\/([a-f0-9-]{36})\/([a-f0-9-]{36})$/.exec(o.key);
   if(!match)return {status:'unknown_key',key:o.key};
   const row=await e.DB.prepare('SELECT status,size FROM ticket_attachments WHERE ticket_id=? AND id=?').bind(match[1],match[2]).first<{status:string;size:number}>();
   return {key:o.key,status:!row?'unregistered':row.status==='READY'&&row.size!==o.size?'size_mismatch':row.status.toLowerCase()};
  }));
  return json({items,next:page.truncated?page.cursor:null,direction});
 }
 const rows=await e.DB.prepare('SELECT id,ticket_id,size,status FROM ticket_attachments WHERE id>? ORDER BY id LIMIT 21').bind(cursor).all<{id:string;ticket_id:string;size:number;status:string}>();
 const items=await Promise.all(rows.results.slice(0,PAGE_SIZE).map(async a=>{
  const key=`tickets/${a.ticket_id}/${a.id}`,o=await bucket.head(key);
  return {key,status:a.status!=='READY'?a.status.toLowerCase():!o?'missing':o.size!==a.size?'size_mismatch':'ready'};
 }));
 return json({items,next:rows.results.length>PAGE_SIZE?rows.results[PAGE_SIZE-1].id:null,direction});
}
