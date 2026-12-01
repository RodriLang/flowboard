export type SprintStatus='PLANNED'|'ACTIVE'|'CLOSED';
export interface Epic {id:string;name:string;description:string}
export interface Sprint extends Epic {start_date:string;end_date:string;status:SprintStatus}
export interface PlanningData {epics:Epic[];sprints:Sprint[];epicLinks:{ticket_id:string;epic_id:string}[];sprintLinks:{ticket_id:string;sprint_id:string}[];completedColumnId:string|null}
export interface PlanningDraft {id:string;name:string;description:string;start_date:string;end_date:string;status:SprintStatus}
