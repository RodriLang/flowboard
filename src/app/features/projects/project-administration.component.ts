import {CdkTrapFocus} from '@angular/cdk/a11y';
import {Component,inject,input,output,signal,OnInit} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../core/api.service';
interface Invitation {id:string;role:string;expires_at:number;used_at:number|null;revoked_at:number|null;invited_email:string|null;accepted_by:string|null}
interface RecoveryTicket {id:string;number:number;title:string;archived_at:string|null;deleted_at:string|null}
export interface AdministrationData {project:{id:string;name:string;description:string;archived_at:string|null};invitations:Invitation[];tickets:RecoveryTicket[];now:number}
@Component({selector:'app-project-administration',standalone:true,imports:[CdkTrapFocus,FormsModule],templateUrl:'./project-administration.component.html',styles:[`.admin-tabs{display:flex;gap:8px;flex-wrap:wrap}.admin-row{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid var(--border)}.admin-row div{min-width:0;overflow-wrap:anywhere}.admin-row small{display:block}.admin-confirm{padding:12px;border:1px solid var(--border);border-radius:8px}.admin-tabs button{flex:1}`]})
export class ProjectAdministrationComponent implements OnInit {
 projectId=input.required<string>(); close=output<void>(); changed=output<void>();
 private api=inject(ApiService); data=signal<AdministrationData|null>(null); busy=signal(false); error=signal(''); notice=signal(''); tab=signal('general'); name=''; description=''; email=''; inviteRole:'MEMBER'|'VIEWER'='MEMBER'; link=signal(''); confirmArchive=signal(false);
 ngOnInit(){void this.load(true)}
 async load(initial=false){try{const d=await this.api.administration(this.projectId());this.data.set(d);if(initial){this.name=d.project.name;this.description=d.project.description}}catch(e){this.error.set(this.message(e))}}
 private message(e:unknown){return e instanceof Error?e.message:'No se pudo completar la operación'}
 async run(action:()=>Promise<unknown>,message:string){if(this.busy())return;this.busy.set(true);this.error.set('');this.notice.set('');try{await action();await this.load();this.notice.set(message);this.changed.emit()}catch(e){this.error.set(this.message(e))}finally{this.busy.set(false)}}
 save(){void this.run(()=>this.api.adminChange(this.projectId(),{name:this.name,description:this.description}),'Proyecto actualizado')}
 archive(value:boolean){this.confirmArchive.set(false);void this.run(()=>this.api.adminChange(this.projectId(),{archived:value}),value?'Proyecto archivado':'Proyecto restaurado')}
 status(i:Invitation){return i.used_at?'Aceptada':i.revoked_at?'Revocada':i.expires_at<=(this.data()?.now??0)?'Vencida':'Pendiente'}
 date(n:number){return new Date(n*1000).toLocaleString('es-AR')}
 generate(){this.link.set('');void this.run(async()=>{this.link.set((await this.api.invite(this.projectId(),this.inviteRole,this.email)).url)},'Invitación creada')}
 revoke(i:Invitation){void this.run(()=>this.api.revokeInvitation(this.projectId(),i.id),'Invitación revocada')}
 restore(t:RecoveryTicket){void this.run(()=>this.api.recovery(this.projectId(),t.id,'restore'),'Ticket restaurado')}
}
