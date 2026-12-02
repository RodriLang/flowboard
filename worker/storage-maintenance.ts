import type {Env} from './http';
// Only DELETING is terminal. Never delete PENDING or unknown keys automatically:
// an upload may still be running or a database restoration may be in progress.
export async function maintainStorage(e:Env){
 const bucket=e.ATTACHMENTS;
 if(!bucket)return {enabled:false,removed:0,failed:0};
 const rows=await e.DB.prepare("SELECT id,ticket_id FROM ticket_attachments WHERE status='DELETING' AND created_at < datetime('now','-1 hour') ORDER BY created_at,id LIMIT 25").all<{id:string;ticket_id:string}>();
 let removed=0,failed=0;
 for(const a of rows.results){try{
  await bucket.delete(`tickets/${a.ticket_id}/${a.id}`);
  const result=await e.DB.prepare("DELETE FROM ticket_attachments WHERE id=? AND status='DELETING'").bind(a.id).run();removed+=result.meta.changes;
 }catch{failed++;console.error('Attachment maintenance failed',a.id)}}
 return {enabled:true,removed,failed};
}
