import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {invitationError,registrationAllowed} from '../worker/invitation-policy.ts';
const valid={used_at:null,revoked_at:null,expires_at:100,archived_at:null,invited_email:'V@Test'};
test('invitation errors distinguish wrong account, expired, used, revoked, archived and invalid',()=>{
 assert.equal(invitationError(valid,'v@test',1),null);assert.equal(invitationError(valid,'other@test',1),'account');
 assert.equal(invitationError({...valid,invited_email:null},'other@test',1),null);assert.equal(invitationError(valid,'v@test',100),'expired');
 assert.equal(invitationError({...valid,used_at:2},'v@test',3),'used');assert.equal(invitationError({...valid,revoked_at:2},'v@test',3),'revoked');
 assert.equal(invitationError({...valid,archived_at:'date'},'v@test',1),'archived');assert.equal(invitationError(null,'v@test',1),'invalid');
});
test('restricted registration preserves existing users, allows bootstrap list and valid invitations only',()=>{
 assert.equal(registrationAllowed(undefined,undefined,'v@test',false,false),true);
 assert.equal(registrationAllowed('INVITE_ONLY','', 'v@test',false,false),false);
 assert.equal(registrationAllowed('INVITE_ONLY','', 'v@test',true,false),true);
 assert.equal(registrationAllowed('INVITE_ONLY','', 'v@test',false,true),true);
 assert.equal(registrationAllowed('INVITE_ONLY',' a@test, V@Test ', 'v@test',false,false),true);
 assert.equal(registrationAllowed('INVITE_ONLY','other@test', 'v@test',false,false),false);
 assert.equal(registrationAllowed('TYPO','', 'v@test',false,false),false);
});
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('worker/invitations.ts');
const sql=name=>source.match(new RegExp('export const '+name+' = `([^`]+)`'))[1];
const guard=sql('INVITE_REGISTRATION_GUARD_SQL').replace('${VALID_INVITATION_SQL}',sql('VALID_INVITATION_SQL'));
const membership=sql('INVITE_MEMBERSHIP_SQL'),consume=sql('INVITE_CONSUME_SQL');
function setup(){const d=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../migrations',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())d.exec(read('migrations/'+f));d.exec("INSERT INTO users(id,google_sub,email,name) VALUES('u','su','u@test','U'); INSERT INTO workspaces VALUES('w','W','u'); INSERT INTO projects(id,workspace_id,name,code) VALUES('p','w','P','PP'); INSERT INTO project_members VALUES('p','u','ADMIN'); INSERT INTO invitations(token_hash,project_id,role,expires_at,created_by,invited_email) VALUES('h','p','MEMBER',100,'u','v@test')");return d;}
function register(d,who,email,time){d.exec('BEGIN');try{d.prepare(guard).run('guard','h',time,email);d.prepare('INSERT INTO users(id,google_sub,email,name) VALUES(?,?,?,?)').run(who,who,email,who);d.prepare(membership).run('h',who);d.prepare(consume).run(time,who,'h');d.exec("DELETE FROM mutation_guards WHERE id='guard'; COMMIT");}catch(e){d.exec('ROLLBACK');throw e}}
test('OAuth invitation transaction rejects wrong email and reused invite without creating users',()=>{const d=setup();assert.throws(()=>register(d,'bad','x@test',1));assert.equal(d.prepare('SELECT COUNT(*) n FROM users').get().n,1);register(d,'good','v@test',2);assert.equal(d.prepare("SELECT role FROM project_members WHERE user_id='good'").get().role,'MEMBER');assert.equal(d.prepare("SELECT used_by FROM invitations WHERE token_hash='h'").get().used_by,'good');assert.throws(()=>register(d,'again','v@test',3));assert.equal(d.prepare('SELECT COUNT(*) n FROM users').get().n,2);d.close()});
test('OAuth invitation transaction rolls back account on failed membership write',()=>{const d=setup();d.exec("CREATE TRIGGER reject_join BEFORE INSERT ON project_members BEGIN SELECT RAISE(ABORT,'test failure'); END;");assert.throws(()=>register(d,'new','v@test',2));assert.equal(d.prepare('SELECT COUNT(*) n FROM users').get().n,1);assert.equal(d.prepare("SELECT used_at FROM invitations WHERE token_hash='h'").get().used_at,null);d.close()});
