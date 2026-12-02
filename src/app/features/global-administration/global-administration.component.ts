import {Component,inject,signal,OnInit,output} from '@angular/core';
import {CdkTrapFocus} from '@angular/cdk/a11y';
import {ApiService} from '../../core/api.service';
type Section='users'|'workspaces'|'projects'|'audit';
interface AdminItem {id:string;name?:string;email?:string;global_role?:string;disabled_at?:string|null;created_at?:string;owner_email?:string;project_count?:number;code?:string;workspace_name?:string;archived_at?:string|null;actor?:string;action?:string;target_id?:string|null;attachment_bytes?:number}
export interface GlobalAdminData {items:AdminItem[];hasMore:boolean;settings:{workspace_creation:'ALL'|'SUPER_ADMIN';project_attachment_limit:number;global_attachment_limit:number};counts:{users:number;workspaces:number;projects:number;attachment_bytes:number;stale_pending:number;deleting:number};registrationMode:string}
@Component({selector:'app-global-administration',standalone:true,imports:[CdkTrapFocus],templateUrl:'./global-administration.component.html',styleUrl:'./global-administration.component.scss'})
export class GlobalAdministrationComponent implements OnInit {
 private api=inject(ApiService);close=output<void>();data=signal<GlobalAdminData|null>(null);section=signal<Section>('users');offset=signal(0);loading=signal(false);saving=signal(false);error=signal('');pending=signal<{action:string;userId?:string;value?:string;projectLimit?:number;globalLimit?:number;label:string}|null>(null);private sequence=0;
 health=signal<{api:boolean;d1:boolean;r2:boolean|null}|null>(null);healthBusy=signal(false);healthError=signal('');
 async checkHealth(){if(this.healthBusy())return;this.healthBusy.set(true);this.healthError.set('');this.health.set(null);try{this.health.set(await this.api.systemHealth())}catch(e){this.healthError.set(e instanceof Error?e.message:'No se pudo consultar el estado')}finally{this.healthBusy.set(false)}}
 diagnostic=signal<{items:{key:string;status:string}[];next:string|null;direction:string}|null>(null);diagnosticBusy=signal(false);diagnosticError=signal('');
 async scan(direction:'r2'|'d1',cursor=''){if(this.diagnosticBusy())return;this.diagnosticBusy.set(true);this.diagnosticError.set('');this.diagnostic.set(null);try{this.diagnostic.set(await this.api.storageDiagnostics(direction,cursor))}catch(e){this.diagnosticError.set(e instanceof Error?e.message:'No se pudo analizar')}finally{this.diagnosticBusy.set(false)}}
 ngOnInit(){void this.load()}
 select(section:Section){this.section.set(section);this.offset.set(0);this.data.set(null);this.pending.set(null);void this.load()}
 page(delta:number){this.offset.update(v=>Math.max(0,v+delta));void this.load()}
 async load(){const seq=++this.sequence;this.loading.set(true);this.error.set('');try{const data=await this.api.globalAdmin(this.section(),this.offset());if(seq===this.sequence)this.data.set(data)}catch(e){if(seq===this.sequence){this.data.set(null);this.error.set(e instanceof Error?e.message:'No se pudo cargar')}}finally{if(seq===this.sequence)this.loading.set(false)}}
 ask(action:string,item:AdminItem){this.pending.set({action,userId:item.id,label:({disable:'Deshabilitar',enable:'Habilitar',revoke_sessions:'Revocar sesiones de'} as Record<string,string>)[action]+' '+item.email})}
 policy(value:string){this.pending.set({action:'workspace_policy',value,label:value==='ALL'?'Permitir nuevos espacios a todos los usuarios':'Restringir nuevos espacios a administradores globales'})}
 storagePolicy(project:string,global:string){const projectLimit=Number(project)*1048576,globalLimit=Number(global)*1048576;if(!Number.isSafeInteger(projectLimit)||!Number.isSafeInteger(globalLimit)||projectLimit<1048576||globalLimit<projectLimit||globalLimit>1099511627776){this.error.set('Ingresá cuotas válidas en MiB: global mayor o igual a proyecto');return}this.pending.set({action:'storage_policy',projectLimit,globalLimit,label:`Cuotas: ${project} MiB por proyecto, ${global} MiB globales`})}
 percent(used:number,limit:number){return Math.min(100,Math.round(used/limit*100))}
 async confirm(){const p=this.pending();if(!p||this.saving())return;this.saving.set(true);this.error.set('');try{await this.api.globalAdminChange(p);this.pending.set(null);await this.load()}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo guardar')}finally{this.saving.set(false)}}
 mib(bytes:number){return (bytes/1048576).toFixed(2)}
}
