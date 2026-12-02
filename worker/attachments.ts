import {Env,fail,id,json} from './http';
import {User} from './auth';
import {role} from './projects';
import {MAX_ATTACHMENT_BYTES,MAX_ATTACHMENTS,mediaType,cleanFilename} from './attachment-validation';

interface Attachment {id:string;ticket_id:string;uploader_id:string;filename:string;media_type:string;size:number;status:string;created_at:string}
async function readLimited(r:Request):Promise<Uint8Array>{
 if(Number(r.headers.get('Content-Length'))>MAX_ATTACHMENT_BYTES)return fail(413,'Máximo 5 MiB por archivo');
 if(!r.body)return fail(400,'Archivo vacío');
 const reader=r.body.getReader(), chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_ATTACHMENT_BYTES){await reader.cancel();return fail(413,'Máximo 5 MiB por archivo')}chunks.push(value)}}finally{reader.releaseLock()}
 if(!size)return fail(400,'Archivo vacío');const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}return bytes;
}
export async function attachments(r:Request,e:Env,u:User,p:string,t:string,item?:string):Promise<Response>{
 const m=r.method;const memberRole=await role(e,p,u,m!=='GET');
 if(!await e.DB.prepare('SELECT id FROM tickets WHERE id=? AND project_id=? AND archived_at IS NULL AND deleted_at IS NULL').bind(t,p).first())return fail(404,'Ticket no encontrado');
 const bucket=e.ATTACHMENTS;
 if(m==='GET'&&!item){const rows=await e.DB.prepare("SELECT a.id,a.filename,a.media_type,a.size,a.created_at,a.uploader_id,a.status,u.name AS uploader FROM ticket_attachments a JOIN users u ON u.id=a.uploader_id WHERE ticket_id=? AND (status='READY' OR (status='DELETING' AND (a.uploader_id=? OR ?='ADMIN'))) ORDER BY a.created_at DESC,a.id").bind(t,u.id,memberRole).all();return json({enabled:!!bucket,files:rows.results});}
 if(!bucket)return fail(503,'El almacenamiento de adjuntos no está configurado');
 if(m==='POST'&&!item){
  const bytes=await readLimited(r),type=mediaType(bytes);if(!type)return fail(415,'Formato no admitido');
  const declared=r.headers.get('Content-Type')?.split(';')[0];if(declared!==type)return fail(415,'El formato del archivo no coincide');
  const name=cleanFilename(new URL(r.url).searchParams.get('name')||'archivo'),a=id(),key=`tickets/${t}/${a}`;
  const result=await (async()=>{try{return await e.DB.prepare(`INSERT INTO ticket_attachments(id,ticket_id,uploader_id,filename,media_type,size,status)
   SELECT ?,t.id,?,?,?,?, 'PENDING' FROM tickets t JOIN projects p ON p.id=t.project_id JOIN project_members m ON m.project_id=p.id
   WHERE t.id=? AND p.id=? AND m.user_id=? AND m.role IN ('ADMIN','MEMBER') AND t.archived_at IS NULL AND t.deleted_at IS NULL AND p.archived_at IS NULL
   AND (SELECT COUNT(*) FROM ticket_attachments WHERE ticket_id=t.id)< ?`).bind(a,u.id,name,type,bytes.length,t,p,u.id,MAX_ATTACHMENTS).run()}catch(err){const message=String(err);if(message.includes('attachment_project_quota'))return fail(409,'El proyecto alcanzó su límite de almacenamiento');if(message.includes('attachment_global_quota'))return fail(409,'La aplicación alcanzó su límite de almacenamiento');if(message.includes('attachment_access'))return fail(403,'Tu cuenta no está habilitada');throw err}})();
  if(!result.meta.changes)return fail(409,'No se pudo reservar el adjunto: límite de 10 archivos o acceso modificado');
  try{const object=await bucket.put(key,bytes);if(!object)throw new Error('R2 put failed');const ready=await e.DB.prepare(`UPDATE ticket_attachments SET status='READY' WHERE id=? AND status='PENDING' AND EXISTS(SELECT 1 FROM tickets t JOIN projects p ON p.id=t.project_id JOIN project_members m ON m.project_id=p.id WHERE t.id=ticket_attachments.ticket_id AND t.archived_at IS NULL AND t.deleted_at IS NULL AND p.archived_at IS NULL AND m.user_id=? AND m.role IN ('ADMIN','MEMBER') AND EXISTS(SELECT 1 FROM users WHERE id=m.user_id AND disabled_at IS NULL))`).bind(a,u.id).run();if(!ready.meta.changes)throw new Error('Attachment reservation no longer valid');}
  catch(err){try{const claimed=await e.DB.prepare("UPDATE ticket_attachments SET status='DELETING' WHERE id=? AND status='PENDING'").bind(a).run();if(claimed.meta.changes){await bucket.delete(key);await e.DB.prepare("DELETE FROM ticket_attachments WHERE id=? AND status='DELETING'").bind(a).run()}}catch{console.error('Attachment cleanup pending',a)}throw err}
  return json({id:a},201);
 }
 if(!item)return fail(405,'Método no permitido');
 const a=await e.DB.prepare('SELECT * FROM ticket_attachments WHERE id=? AND ticket_id=?').bind(item,t).first<Attachment>();if(!a)return fail(404,'Adjunto no encontrado');const key=`tickets/${t}/${a.id}`;
 if(m==='GET'&&a.status==='READY'){
  const object=await bucket.get(key);if(!object)return fail(404,'Archivo no disponible');
  const inline=new URL(r.url).searchParams.get('preview')==='1'&&a.media_type.startsWith('image/');
  const encoded=encodeURIComponent(a.filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));
  return new Response(object.body,{headers:{'Content-Type':a.media_type,'Content-Disposition':`${inline?'inline':'attachment'}; filename="archivo"; filename*=UTF-8''${encoded}`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}});
 }
 if(m==='DELETE'&&(a.status==='READY'||a.status==='DELETING')){
  if(memberRole!=='ADMIN'&&a.uploader_id!==u.id)return fail(403,'Solo el autor o un administrador puede eliminar el adjunto');
  const changed=await e.DB.prepare(`UPDATE ticket_attachments SET status='DELETING' WHERE id=? AND status IN ('READY','DELETING') AND EXISTS(SELECT 1 FROM tickets t JOIN projects p ON p.id=t.project_id JOIN project_members m ON m.project_id=p.id WHERE t.id=ticket_attachments.ticket_id AND t.archived_at IS NULL AND t.deleted_at IS NULL AND p.archived_at IS NULL AND m.user_id=? AND EXISTS(SELECT 1 FROM users WHERE id=m.user_id AND disabled_at IS NULL) AND (m.role='ADMIN' OR (m.role='MEMBER' AND ticket_attachments.uploader_id=m.user_id)))`).bind(a.id,u.id).run();if(!changed.meta.changes)return fail(409,'El acceso cambió');
  await bucket.delete(key);await e.DB.prepare("DELETE FROM ticket_attachments WHERE id=? AND status='DELETING'").bind(a.id).run();return json({ok:true});
 }
 return fail(404,'Adjunto no disponible');
}
