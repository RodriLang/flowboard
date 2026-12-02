import {Env,hash} from './http';
import {invitationError,InvitationState} from './invitation-policy';
export {invitationMessages,registrationAllowed} from './invitation-policy';
export async function checkInvitation(e:Env,t:string,email:string,ts:number){
 if(!/^[a-f0-9]{64}$/.test(t))return 'invalid' as const;
 const row=await e.DB.prepare('SELECT i.used_at,i.revoked_at,i.expires_at,i.invited_email,p.archived_at FROM invitations i JOIN projects p ON p.id=i.project_id WHERE i.token_hash=?').bind(await hash(t)).first<InvitationState>();
 return invitationError(row,email,ts);
}

// Keep the validity check and consumption in the same D1 transaction as OAuth registration.
export const VALID_INVITATION_SQL = `SELECT i.project_id,i.role FROM invitations i JOIN projects p ON p.id=i.project_id WHERE i.token_hash=? AND i.used_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>? AND (i.invited_email IS NULL OR lower(i.invited_email)=?) AND p.archived_at IS NULL`;
export const INVITE_REGISTRATION_GUARD_SQL = `INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN EXISTS(${VALID_INVITATION_SQL}) THEN 1 ELSE 0 END`;
export const INVITE_MEMBERSHIP_SQL = `INSERT OR IGNORE INTO project_members(project_id,user_id,role) SELECT i.project_id,u.id,i.role FROM invitations i CROSS JOIN users u WHERE i.token_hash=? AND u.google_sub=?`;
export const INVITE_CONSUME_SQL = `UPDATE invitations SET used_at=?,used_by=(SELECT id FROM users WHERE google_sub=?) WHERE token_hash=?`;
