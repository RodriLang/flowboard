import {CdkTrapFocus} from '@angular/cdk/a11y';
import {Component,input,output,signal,inject} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../core/api.service';
import {Board,Role} from '../../core/models';
@Component({selector:'app-project-settings',standalone:true,imports:[CdkTrapFocus,FormsModule],templateUrl:'./project-settings.component.html'})
export class ProjectSettingsComponent {
 board=input.required<Board>(); userId=input.required<string>(); close=output<void>(); changed=output<void>(); invite=output<void>();
 private api=inject(ApiService); tab=signal<'columns'|'labels'|'members'>('columns'); busy=signal(false); error=signal(''); editing=signal(''); name=signal(''); color=signal('#6366f1'); removal=signal<{resource:string;id:string;name:string}|null>(null);
 roles:Role[]=['ADMIN','MEMBER','VIEWER']; roleNames:Record<Role,string>={ADMIN:'Administrador',MEMBER:'Integrante',VIEWER:'Lector'};
 select(tab:'columns'|'labels'|'members'){this.tab.set(tab);this.reset();this.removal.set(null);this.error.set('');}
 reset(){this.editing.set('');this.name.set('');this.color.set('#6366f1');}
 edit(item:{id:string;name:string;color:string}){this.editing.set(item.id);this.name.set(item.name);this.color.set(item.color);}
 async run(resource:string,method:string,id?:string,body?:unknown){if(this.busy())return;this.busy.set(true);this.error.set('');try{await this.api.settings(this.board().project.id,resource,method,id,body);this.changed.emit();this.reset();this.removal.set(null);}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo guardar');}finally{this.busy.set(false);}}
 save(){if(!this.name().trim())return;void this.run(this.tab(),this.editing()?'PATCH':'POST',this.editing()||undefined,{name:this.name(),color:this.color()});}
 confirm(){const r=this.removal();if(r)void this.run(r.resource,'DELETE',r.id);}
}
