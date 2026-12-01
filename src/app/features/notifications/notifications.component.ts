import {Component,HostListener,OnInit,OnDestroy,inject,output,signal,computed} from '@angular/core';
import {ApiService} from '../../core/api.service';
import {NotificationItem} from '../../core/models';

@Component({selector:'app-notifications',standalone:true,templateUrl:'./notifications.component.html',styleUrl:'./notifications.component.scss'})
export class NotificationsComponent implements OnInit,OnDestroy {
 private api=inject(ApiService);private timer?:ReturnType<typeof setInterval>;private destroyed=false;
 selected=output<NotificationItem>();opened=signal(false);items=signal<NotificationItem[]>([]);unread=signal(0);loading=signal(false);busy=signal(false);error=signal('');onlyUnread=signal(false);
 visible=computed(()=>this.items().filter(n=>!this.onlyUnread()||!n.read_at));
 readonly labels:Record<NotificationItem['kind'],string>={ASSIGNED:'te asignó un ticket',COMMENT:'comentó un ticket',MENTION:'te mencionó en un comentario',STATUS:'cambió el estado de un ticket'};
 ngOnInit(){void this.refresh();this.timer=setInterval(()=>{if(document.visibilityState==='visible')void this.refresh()},30000)}
 ngOnDestroy(){this.destroyed=true;clearInterval(this.timer)}
 @HostListener('document:keydown.escape') close(){this.opened.set(false)}
 toggleUnread(){this.onlyUnread.update(v=>!v)}
 toggle(){this.opened.update(v=>!v);if(this.opened())void this.refresh()}
 async refresh(){if(this.loading()||this.busy()||this.destroyed)return;this.loading.set(true);try{const page=await this.api.notifications();if(!this.destroyed){this.items.set(page.items);this.unread.set(page.unread);this.error.set('')}}catch(e){this.error.set(e instanceof Error?e.message:'No se pudieron cargar las notificaciones')}finally{this.loading.set(false)}}
 async read(id:string){if(this.busy()||this.loading())return false;this.busy.set(true);try{await this.api.readNotification(id);this.error.set('');return true}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo marcar como leída');return false}finally{this.busy.set(false);void this.refresh()}}
 async open(n:NotificationItem){if(this.busy()||this.loading())return;if(!n.read_at&&!await this.read(n.id))return;this.opened.set(false);this.selected.emit(n)}
 date(value:string){return new Date(value.replace(' ','T')+'Z').toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'})}
}
