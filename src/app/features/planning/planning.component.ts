import {Component,computed,effect,inject,input,output,signal,OnDestroy} from '@angular/core';
import {ApiService} from '../../core/api.service';
import {Board,Ticket} from '../../core/models';
import {Epic,Sprint,PlanningData,PlanningDraft,SprintStatus} from './planning.models';
import {completionColumn,localDate,progress} from './planning.metrics';
@Component({selector:'app-planning',standalone:true,templateUrl:'./planning.component.html',styleUrl:'./planning.component.scss'})
export class PlanningComponent implements OnDestroy {
 board=input.required<Board>();openTicket=output<Ticket>();
 private api=inject(ApiService);private request=0;private inFlight=0;private timer?:ReturnType<typeof setInterval>;private destroyed=false;
 private projectId=computed(()=>this.board().project.id);
 data=signal<PlanningData|null>(null);loading=signal(true);busy=signal(false);error=signal('');notice=signal('');
 tab=signal<'overview'|'epics'|'sprints'|'tickets'>('overview');draft=signal<PlanningDraft|null>(null);
 removal=signal<{resource:'epics'|'sprints';id:string;name:string}|null>(null);
 query=signal('');epicFilter=signal('all');sprintFilter=signal('all');selectedTicket=signal('');selectedEpic=signal('');selectedSprint=signal('');
 admin=computed(()=>this.board().role==='ADMIN');writable=computed(()=>this.board().role!=='VIEWER');
 completed=computed(()=>completionColumn(this.board().columns,this.data()?.completedColumnId??null));
 overall=computed(()=>progress(this.board().tickets,this.completed()));
 backlog=computed(()=>this.board().tickets.filter(t=>this.board().columns.some(c=>c.id===t.column_id&&c.is_backlog===1)).length);
 overdue=computed(()=>this.completed()===null?null:this.board().tickets.filter(t=>t.column_id!==this.completed()&&!!t.due_date&&t.due_date<localDate()).length);
 epicMap=computed(()=>new Map(this.data()?.epicLinks.map(a=>[a.ticket_id,a.epic_id])??[]));
 sprintMap=computed(()=>new Map(this.data()?.sprintLinks.map(a=>[a.ticket_id,a.sprint_id])??[]));
 filteredTickets=computed(()=>{const q=this.query().trim().toLowerCase();return this.board().tickets.filter(t=>(!q||`${this.board().project.code}-${t.number} ${t.title}`.toLowerCase().includes(q))&&(this.epicFilter()==='all'||(this.epicMap().get(t.id)??'none')===this.epicFilter())&&(this.sprintFilter()==='all'||(this.sprintMap().get(t.id)??'none')===this.sprintFilter()));});
 hasActive(sprints:readonly Sprint[]){return sprints.some(s=>s.status==='ACTIVE');}
 statuses:Record<SprintStatus,string>={PLANNED:'Planificado',ACTIVE:'Activo',CLOSED:'Cerrado'};
 constructor(){effect(()=>{const p=this.projectId();void this.load(p);});this.timer=setInterval(()=>{if(document.visibilityState==='visible'&&!this.busy()&&!this.draft()&&!this.selectedTicket()&&!this.inFlight)void this.load(this.projectId(),true)},30000);}
 ngOnDestroy(){this.destroyed=true;++this.request;clearInterval(this.timer);}
 private message(e:unknown){return e instanceof Error?e.message:'No se pudo guardar';}
 async load(p=this.projectId(),silent=false){const seq=++this.request;this.inFlight++;if(!silent){this.loading.set(true);this.error.set('');}try{const d=await this.api.planning(p);if(!this.destroyed&&seq===this.request&&p===this.projectId())this.data.set(d);return true;}catch(e){if(!this.destroyed&&seq===this.request&&!silent)this.error.set(this.message(e));return false;}finally{this.inFlight--;if(!this.destroyed&&seq===this.request)this.loading.set(false);}}
 select(tab:'overview'|'epics'|'sprints'|'tickets'){if(this.busy())return;this.tab.set(tab);this.draft.set(null);this.removal.set(null);this.selectedTicket.set('');this.notice.set('');this.error.set('');}
 groupProgress(kind:'epic'|'sprint',id:string){const map=kind==='epic'?this.epicMap():this.sprintMap();return progress(this.board().tickets.filter(t=>map.get(t.id)===id),this.completed());}
 countColumn(id:string){return this.board().tickets.filter(t=>t.column_id===id).length;}
 nameEpic(t:string){return this.data()?.epics.find(e=>e.id===this.epicMap().get(t))?.name??'Sin épica';}
 nameSprint(t:string){return this.data()?.sprints.find(s=>s.id===this.sprintMap().get(t))?.name??'Sin sprint';}
 columnName(id:string){return this.board().columns.find(c=>c.id===id)?.name??'Estado';}
 async mutate(resource:string,method:string,item?:string,payload?:unknown){if(this.busy())return false;const p=this.projectId();++this.request;this.busy.set(true);this.error.set('');this.notice.set('');try{await this.api.updatePlanning(p,resource,method,item,payload);const loaded=await this.load(p);this.notice.set(loaded?'Cambios guardados':'Cambios guardados. Actualizá para verlos.');return true;}catch(e){this.error.set(this.message(e));return false;}finally{this.busy.set(false);}}
 setCompleted(id:string){void this.mutate('completion','PUT',undefined,{columnId:id||null});}
 editGroup(group?:Epic|Sprint){const sprint=group&&'status' in group?group:undefined;this.removal.set(null);this.draft.set({id:group?.id??'',name:group?.name??'',description:group?.description??'',start_date:sprint?.start_date??localDate(),end_date:sprint?.end_date??localDate(),status:sprint?.status??'PLANNED'});}
 patchDraft(p:Partial<PlanningDraft>){this.draft.update(d=>d?{...d,...p}:null);}
 async saveGroup(){const d=this.draft();if(!d||!d.name.trim())return;const resource=this.tab()==='epics'?'epics':'sprints';if(await this.mutate(resource,d.id?'PATCH':'POST',d.id||undefined,d))this.draft.set(null);}
 async transition(s:Sprint,status:SprintStatus){if(await this.mutate('sprints','PATCH',s.id,{...s,status}))this.draft.set(null);}
 async deleteGroup(){const r=this.removal();if(r&&await this.mutate(r.resource,'DELETE',r.id))this.removal.set(null);}
 showTickets(kind:'epic'|'sprint',id:string){this.select('tickets');this.query.set('');this.epicFilter.set(kind==='epic'?id:'all');this.sprintFilter.set(kind==='sprint'?id:'all');}
 editAssignment(t:Ticket){this.selectedTicket.set(t.id);this.selectedEpic.set(this.epicMap().get(t.id)??'');this.selectedSprint.set(this.sprintMap().get(t.id)??'');}
 async saveAssignment(){const t=this.selectedTicket();if(t&&await this.mutate('tickets','PUT',t,{epicId:this.selectedEpic()||null,sprintId:this.selectedSprint()||null}))this.selectedTicket.set('');}
}
