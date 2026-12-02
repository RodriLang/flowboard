export type Role='ADMIN'|'MEMBER'|'VIEWER';
export type TicketType='STORY'|'TASK'|'BUG'|'IMPROVEMENT';
export type Priority='LOW'|'MEDIUM'|'HIGH'|'URGENT';
export interface User {id:string;name:string;email:string;avatar:string|null;global_role?:'USER'|'SUPER_ADMIN';can_create_workspace?:number}
export interface Member extends User {role:Role}
export interface Workspace {id:string;name:string}
export interface Project {id:string;name:string;code:string;workspace_id:string;workspace_name:string;role:Role;archived_at?:string|null}
export interface Column {id:string;name:string;color:string;position:number;is_backlog:number}
export interface TicketDraft {effort?:number|null;title:string;description:string;type:TicketType;priority:Priority;column_id:string;assignee_id:string|null;due_date:string|null}
export interface Ticket extends TicketDraft {blocked?:number;revision:number;id:string;number:number;creator_id:string;position:number;created_at:string;updated_at:string}
export interface Label {id:string;name:string;color:string}
export interface Board {labels:Label[];assignments:{ticket_id:string;label_id:string}[];project:Pick<Project,'id'|'name'|'code'|'archived_at'>&{description?:string};role:Role;columns:Column[];tickets:Ticket[];members:Member[]}
export const TYPES:Record<TicketType,string>={STORY:'Historia',TASK:'Tarea',BUG:'Bug',IMPROVEMENT:'Mejora'};
export const PRIORITIES:Record<Priority,string>={LOW:'Baja',MEDIUM:'Media',HIGH:'Alta',URGENT:'Urgente'};

export interface TicketComment {id:string;body:string;author:string;created_at:string}
export interface Subtask {id:string;title:string;completed:number}
export interface TicketActivity {id:string;action:string;detail:string;actor:string;created_at:string}
export interface TicketDetail {comments:TicketComment[];subtasks:Subtask[];activity:TicketActivity[]}

export interface AssignedTicket {id:string;number:number;title:string;type:TicketType;priority:Priority;due_date:string|null;project_id:string;project_name:string;project_code:string;column_name:string;column_color:string;is_backlog:number}

export interface NotificationItem {id:string;kind:'ASSIGNED'|'COMMENT'|'MENTION'|'STATUS';created_at:string;read_at:string|null;actor:string;ticket_id:string;title:string;number:number;project_id:string;project_code:string}
export interface NotificationPage {items:NotificationItem[];unread:number}
