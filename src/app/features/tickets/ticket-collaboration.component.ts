import {Component,computed,effect,inject,input,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../core/api.service';
import {Member,Subtask,TicketDetail} from '../../core/models';
@Component({selector:'app-ticket-collaboration',standalone:true,imports:[FormsModule],templateUrl:'./ticket-collaboration.component.html',styleUrl:'./ticket-collaboration.component.scss'})
export class TicketCollaborationComponent {
 private api=inject(ApiService);projectId=input.required<string>();ticketId=input.required<string>();readonly=input(false);members=input<Member[]>([]);
 data=signal<TicketDetail|null>(null);loading=signal(true);busy=signal(false);error=signal('');tab=signal<'comments'|'activity'>('comments');comment=signal('');title=signal('');
 completed=computed(()=>this.data()?.subtasks.filter(s=>s.completed).length??0);
 constructor(){effect(()=>{const p=this.projectId(),t=this.ticketId();this.data.set(null);void this.load(p,t);});}
 async load(p=this.projectId(),t=this.ticketId()){this.loading.set(true);try{const data=await this.api.detail(p,t);if(p===this.projectId()&&t===this.ticketId())this.data.set(data)}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo cargar el detalle')}finally{this.loading.set(false)}}
 private async mutate(action:()=>Promise<unknown>,success=()=>{}){if(this.busy()||this.readonly())return;this.busy.set(true);this.error.set('');try{await action();success();await this.load()}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo guardar')}finally{this.busy.set(false)}}
 mention(email:string){if(!email)return;this.comment.update(text=>(text.trimEnd()+" @"+email+" ").trimStart().slice(0,4000))}
 addComment(){const text=this.comment().trim();if(text)void this.mutate(()=>this.api.comment(this.projectId(),this.ticketId(),text),()=>this.comment.set(''))}
 addSubtask(){const title=this.title().trim();if(title)void this.mutate(()=>this.api.addSubtask(this.projectId(),this.ticketId(),title),()=>this.title.set(''))}
 toggle(s:Subtask){void this.mutate(()=>this.api.completeSubtask(this.projectId(),this.ticketId(),s.id,!s.completed))}
 remove(s:Subtask){void this.mutate(()=>this.api.removeSubtask(this.projectId(),this.ticketId(),s.id))}
 date(value:string){return new Date(value.replace(' ','T')+'Z').toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'})}
}
