import {Component,input,computed,effect,signal,inject,output} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../core/api.service';
import {Board,Ticket} from '../../core/models';
export interface GitHubRepository {id:string;full_name:string;open_from:string|null;open_to:string|null;merge_from:string|null;merge_to:string|null}
export interface GitHubLink {repository_id:string;full_name:string;ticket_number:number;kind:'PR'|'COMMIT';external_id:string;title:string;branch:string;status:string;event_at:string}
export interface GitHubData {repositories:GitHubRepository[];links:GitHubLink[]}
@Component({selector:'app-github',standalone:true,imports:[FormsModule],templateUrl:'./github.component.html',styleUrl:'./github.component.scss'})
export class GitHubComponent {
 board=input.required<Board>();openTicket=output<Ticket>();private api=inject(ApiService);private generation=0;
 data=signal<GitHubData|null>(null);error=signal('');busy=signal(false);name=signal('');query=signal('');setup=signal<{url:string;secret:string}|null>(null);draft=signal<GitHubRepository|null>(null);remove=signal<GitHubRepository|null>(null);
 admin=computed(()=>this.board().role==='ADMIN');columns=computed(()=>this.board().columns.filter(c=>!c.is_backlog));
 rows=computed(()=>{const q=this.query().trim().toLowerCase();return (this.data()?.links??[]).filter(l=>!q||`${this.board().project.code}-${l.ticket_number} ${l.title} ${l.branch} ${l.full_name}`.toLowerCase().includes(q));});
 constructor(){effect(()=>{const p=this.board().project.id;this.setup.set(null);this.draft.set(null);this.remove.set(null);this.name.set('');this.data.set(null);void this.load(p);});}
 async load(p=this.board().project.id){const g=++this.generation;this.error.set('');try{const data=await this.api.github(p);if(g===this.generation)this.data.set(data);}catch(e){if(g===this.generation)this.error.set(e instanceof Error?e.message:'No se pudo cargar GitHub');}}
 async action(method:string,id?:string,b?:unknown){if(this.busy())return;const p=this.board().project.id;this.busy.set(true);this.error.set('');try{await this.api.updateGithub(p,method,id,b);if(this.board().project.id===p){this.name.set('');this.draft.set(null);this.remove.set(null);this.setup.set(null);await this.load(p);}}catch(e){if(this.board().project.id===p)this.error.set(e instanceof Error?e.message:'No se pudo guardar');}finally{this.busy.set(false);}}
 async showSetup(id:string){const p=this.board().project.id;this.setup.set(null);this.error.set('');try{const s=await this.api.githubSetup(p,id);if(this.board().project.id===p)this.setup.set(s);}catch(e){if(this.board().project.id===p)this.error.set(e instanceof Error?e.message:'No se pudo cargar la configuración');}}
 editRules(r:GitHubRepository){this.draft.set({...r});}
 ticket(n:number){const t=this.board().tickets.find(t=>t.number===n);if(t)this.openTicket.emit(t);}
 link(l:GitHubLink){return 'https://github.com/'+l.full_name+(l.kind==='PR'?'/pull/':'/commit/')+l.external_id;}
}
