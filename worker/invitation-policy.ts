export const invitationMessages = {
 invalid:'La invitación no es válida.', expired:'Esta invitación ha vencido. Solicitá una nueva al administrador.', used:'Esta invitación ya fue utilizada.', revoked:'Esta invitación fue revocada por un administrador.', archived:'El proyecto está archivado y no admite nuevos integrantes.', account:'Esta invitación está destinada a otra cuenta de correo electrónico. Iniciá sesión con la cuenta correspondiente.', restricted:'El registro está restringido. Necesitás una invitación válida.'
} as const;
export type InvitationError=keyof typeof invitationMessages;
export interface InvitationState {used_at:number|null;revoked_at:number|null;expires_at:number;invited_email:string|null;archived_at:string|null}
export function invitationError(row:InvitationState|null,email:string,ts:number):InvitationError|null {
 if(!row)return 'invalid';
 if(row.revoked_at!==null)return 'revoked';
 if(row.used_at!==null)return 'used';
 if(row.expires_at<=ts)return 'expired';
 if(row.archived_at!==null)return 'archived';
 if(row.invited_email!==null&&row.invited_email.toLowerCase()!==email.toLowerCase())return 'account';
 return null;
}
export function registrationAllowed(mode:string|undefined,allowlist:string|undefined,email:string,existing:boolean,validInvitation:boolean){
 if(existing||validInvitation)return true;
 if((mode??'OPEN')==='OPEN')return true;
 return (allowlist??'').split(',').some(x=>x.trim().toLowerCase()===email.toLowerCase());
}
