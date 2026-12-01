import {Component,input,output,signal,computed,inject,effect} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Board,Ticket,PRIORITIES} from '../../core/models';
import {ApiService} from '../../core/api.service';
@Component({selector:'app-bulk',standalone:true,imports:[FormsModule],templateUrl:'./bulk.component.html'})
export class BulkComponent {
 private api=inject(ApiService);board=input.required<Board>();rows=input.required<Ticket[]>();changed=output<void>();selected=signal<string[]>([]);opened=signal(false);action=signal('priority');value=signal('');error=signal('');busy=signal(false);confirm=signal(false);snapshot:{id:string;revision:number}[]=[];
 priorities=Object.entries(PRIORITIES);chosen=computed(()=>this.rows().filter(t=>this.selected().includes(t.id)));
 constructor(){effect(()=>{this.board().project.id;this.selected.set([]);this.confirm.set(false)})}
 toggle(id:string){this.confirm.set(false);this.selected.update(s=>s.includes(id)?s.filter(x=>x!==id):s.length<10?[...s,id]:s)}
 review(){this.snapshot=this.chosen().map(t=>({id:t.id,revision:t.revision}));this.confirm.set(true)}
 async apply(){if(this.busy()||!this.snapshot.length||!this.value()||!this.confirm()||this.board().role==='VIEWER'||this.board().project.archived_at)return;this.busy.set(true);this.error.set('');try{await this.api.bulk(this.board().project.id,{action:this.action(),value:this.value()==='none'?null:this.value(),tickets:this.snapshot});this.selected.set([]);this.confirm.set(false);this.opened.set(false);this.changed.emit()}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo aplicar');this.confirm.set(false);this.changed.emit()}finally{this.busy.set(false)}}
 exportCsv(){const cell=(v:unknown)=>{let s=String(v??'');if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const lines=[['Código','Título','Estado','Prioridad','Responsable','Vencimiento','Puntos','Bloqueado'],...this.rows().map(t=>[this.board().project.code+'-'+t.number,t.title,this.board().columns.find(c=>c.id===t.column_id)?.name,PRIORITIES[t.priority],this.board().members.find(m=>m.id===t.assignee_id)?.name,t.due_date,t.effort,t.blocked?'Sí':'No'])];const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=this.board().project.code+'-tickets.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
