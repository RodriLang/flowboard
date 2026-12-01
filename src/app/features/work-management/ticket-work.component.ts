import {Component,input,output,signal,computed,inject,effect} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../core/api.service';
import {Board} from '../../core/models';
@Component({selector:'app-ticket-work',standalone:true,imports:[FormsModule],templateUrl:'./ticket-work.component.html'})
export class TicketWorkComponent {
 private api=inject(ApiService);board=input.required<Board>();ticketId=input.required<string>();userId=input.required<string>();readonly=input(false);changed=output<void>();
 data=signal<Awaited<ReturnType<ApiService['work']>>|null>(null);error=signal('');busy=signal(false);candidate=signal('');private sequence=0;
 ticket=computed(()=>this.board().tickets.find(t=>t.id===this.ticketId()));
 options=computed(()=>this.board().tickets.filter(t=>t.id!==this.ticketId()&&!this.data()?.dependencies.some(d=>d.id===t.id)));
 following=computed(()=>!!this.data()?.followers.some(f=>f.id===this.userId()));
 constructor(){effect(()=>{const p=this.board().project.id,t=this.ticketId();void this.load(p,t)})}
 async load(p=this.board().project.id,t=this.ticketId()){const seq=++this.sequence;try{const d=await this.api.work(p,t);if(seq===this.sequence){this.data.set(d);}}catch(e){if(seq===this.sequence)this.error.set(e instanceof Error?e.message:'No se pudo cargar')}}
 async change(action:string,extra:Record<string,unknown>={}){if(this.busy()||this.readonly())return;this.busy.set(true);this.error.set('');try{await this.api.changeWork(this.board().project.id,this.ticketId(),{action,...extra});this.candidate.set('');this.changed.emit();await this.load()}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo guardar')}finally{this.busy.set(false)}}

}
