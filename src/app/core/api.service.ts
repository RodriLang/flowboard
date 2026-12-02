import type {AdministrationData} from '../features/projects/project-administration.component';
import type {GitHubData} from '../features/github/github.component';
import {PlanningData} from '../features/planning/planning.models';
import {Injectable} from '@angular/core';
import {AssignedTicket,NotificationPage,Board,Project,Role,TicketDetail,TicketDraft,User,Workspace} from './models';
export class ApiError extends Error {constructor(public status:number,message:string){super(message)}}
@Injectable({providedIn:'root'})
export class ApiService {
 private async request<T>(path:string,method='GET',body?:unknown):Promise<T>{let r:Response;try{r=await fetch('/api'+path,{method,credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});}catch{throw new ApiError(0,'No se pudo conectar. Revisá tu conexión e intentá nuevamente.')}const data=await r.json().catch(()=>null);if(!r.ok)throw new ApiError(r.status,r.status===401?'Tu sesión venció. Copiá los cambios pendientes antes de volver a ingresar.':data?.error??`Error ${r.status}`);return data as T}
 globalAdmin(section:string,offset:number){return this.request<import('../features/global-administration/global-administration.component').GlobalAdminData>(`/global-administration?section=${encodeURIComponent(section)}&offset=${offset}`)}
 systemHealth(){return this.request<{api:boolean;d1:boolean;r2:boolean|null}>('/global-administration/health')}
 storageDiagnostics(direction:'r2'|'d1',cursor:string){return this.request<{items:{key:string;status:string}[];next:string|null;direction:string}>(`/global-administration/storage-diagnostics?direction=${direction}&cursor=${encodeURIComponent(cursor)}`)}
 globalAdminChange(b:unknown){return this.request('/global-administration','POST',b)}
 work(p:string,t:string){return this.request<{dependencies:{id:string;number:number;title:string;done:number;deleted_at:string|null;archived_at:string|null}[];followers:{id:string;name:string}[]}>(`/projects/${p}/work/${t}`)}
 changeWork(p:string,t:string,b:unknown){return this.request(`/projects/${p}/work/${t}`,'POST',b)}
 bulk(p:string,b:unknown){return this.request(`/projects/${p}/work`,'POST',b)}
 search(q:string){return this.request<{tickets:AssignedTicket[];truncated:boolean}>('/search?q='+encodeURIComponent(q))}
 templates(p:string){return this.request<{templates:{type:TicketDraft['type'];description:string}[]}>(`/projects/${p}/templates`)}
 saveTemplate(p:string,type:TicketDraft['type'],description:string){return this.request(`/projects/${p}/templates`,'PUT',{type,description})}
 administration(p:string){return this.request<AdministrationData>(`/projects/${p}/administration`)}
 adminChange(p:string,b:unknown){return this.request(`/projects/${p}/administration`,'PATCH',b)}
 revokeInvitation(p:string,id:string){return this.request(`/projects/${p}/invitation-management/${id}`,'DELETE')}
 recovery(p:string,t:string,action:'archive'|'restore'){return this.request(`/projects/${p}/recovery/${t}`,'POST',{action})}
 github(p:string,ticket?:number){return this.request<GitHubData>(`/projects/${p}/github${ticket?'?ticket='+ticket:''}`)}
 githubSetup(p:string,id:string){return this.request<{url:string;secret:string}>(`/projects/${p}/github/${id}`)}
 updateGithub(p:string,method:string,id?:string,b?:unknown){return this.request(`/projects/${p}/github${id?'/'+id:''}`,method,b)}
 planning(p:string){return this.request<PlanningData>(`/projects/${p}/planning`)}
 updatePlanning(p:string,resource:string,method:string,item?:string,body?:unknown){return this.request(`/projects/${p}/planning/${resource}${item?'/'+item:''}`,method,body)}
 settings(p:string,resource:string,method:string,id?:string,body?:unknown){return this.request(`/projects/${p}/${resource}${id?'/'+id:''}`,method,body)}
 setLabels(p:string,t:string,labels:string[]){return this.request(`/projects/${p}/tickets/${t}/labels`,'PUT',{labels})}
 notifications(){return this.request<NotificationPage>('/notifications')}
 readNotification(id:string){return this.request(`/notifications/${id}`,'POST')}
 myTasks(){return this.request<{tickets:AssignedTicket[]}>('/my-tasks')}
 me(){return this.request<{user:User|null}>('/me')}
 logoutAll(){return this.request('/auth/logout-all','POST')}
 logout(){return this.request('/auth/logout','POST')}
 projects(){return this.request<{projects:Project[];workspaces:Workspace[]}>('/projects')}
 workspace(name:string){return this.request<{id:string}>('/workspaces','POST',{name})}
 project(workspaceId:string,name:string,code:string){return this.request<{id:string}>('/projects','POST',{workspaceId,name,code})}
 board(p:string){return this.request<Board>(`/projects/${p}/board`)}
 create(p:string,b:TicketDraft,request_id:string){return this.request(`/projects/${p}/tickets`,'POST',{...b,request_id})}
 update(p:string,t:string,b:TicketDraft,revision:number){return this.request(`/projects/${p}/tickets/${t}`,'PATCH',{...b,revision})}
 move(p:string,t:string,column_id:string,before_id:string|null,revision:number){return this.request(`/projects/${p}/tickets/${t}/move`,'POST',{column_id,before_id,revision})}
 remove(p:string,t:string){return this.request(`/projects/${p}/tickets/${t}`,'DELETE')}
 detail(p:string,t:string){return this.request<TicketDetail>(`/projects/${p}/tickets/${t}/detail`)}
 comment(p:string,t:string,body:string){return this.request(`/projects/${p}/tickets/${t}/comments`,'POST',{body})}
 addSubtask(p:string,t:string,title:string){return this.request(`/projects/${p}/tickets/${t}/subtasks`,'POST',{title})}
 completeSubtask(p:string,t:string,id:string,completed:boolean){return this.request(`/projects/${p}/tickets/${t}/subtasks/${id}`,'PATCH',{completed})}
 removeSubtask(p:string,t:string,id:string){return this.request(`/projects/${p}/tickets/${t}/subtasks/${id}`,'DELETE')}
 invite(p:string,role:Exclude<Role,'ADMIN'>,email?:string){return this.request<{url:string;expiresInDays:number}>(`/projects/${p}/invitations`,'POST',{role,email})}
 accept(token:string){return this.request<{id:string}>('/invitations/accept','POST',{token})}
}
