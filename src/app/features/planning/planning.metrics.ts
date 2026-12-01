import {Ticket,Column} from '../../core/models';
export function progress(tickets:readonly Ticket[],completedColumn:string|null){
 const total=tickets.length,done=completedColumn===null?null:tickets.filter(t=>t.column_id===completedColumn).length;
 return {total,done,percent:done===null?null:total?Math.round(done*100/total):0};
}
export function completionColumn(columns:readonly Column[],id:string|null){return columns.find(c=>c.id===id&&c.is_backlog!==1)?.id??null;}
export function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
