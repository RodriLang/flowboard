import {checkInvitation,registrationAllowed,VALID_INVITATION_SQL,INVITE_REGISTRATION_GUARD_SQL,INVITE_MEMBERSHIP_SQL,INVITE_CONSUME_SQL} from './invitations';
import {Env,fail,hash,id,token,cookie,setCookie,now,json} from './http';
export interface User {id:string;email:string;name:string;avatar:string|null;global_role:'USER'|'SUPER_ADMIN';can_create_workspace:number}
export async function current(r:Request,e:Env):Promise<User|null>{const t=cookie(r,'fb_session');if(!/^[a-f0-9]{64}$/.test(t))return null;return e.DB.prepare(`SELECT u.id,u.email,u.name,u.avatar,u.global_role,CASE WHEN u.global_role='SUPER_ADMIN' OR (SELECT workspace_creation FROM global_settings WHERE id=1)='ALL' THEN 1 ELSE 0 END AS can_create_workspace FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.disabled_at IS NULL`).bind(await hash(t),now()).first<User>()}
export async function requireUser(r:Request,e:Env){return await current(r,e)??fail(401,'Iniciá sesión')}
function redirect(location:string,cookies:string[]=[]){const h=new Headers({Location:location,'Cache-Control':'no-store'});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:302,headers:h})}
async function challenge(v:string){const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export async function start(r:Request,e:Env){const u=new URL(r.url),state=token(),verifier=token();const invite=u.searchParams.get('invite')??'';if(invite&&!/^[a-f0-9]{64}$/.test(invite))return redirect('/?authError=invalid');const project=u.searchParams.get('project')??'',ticket=u.searchParams.get('ticket')??'';const link=/^[a-f0-9-]{36}$/.test(project)&&/^[a-f0-9-]{36}$/.test(ticket)?project+':'+ticket:'';const q=new URLSearchParams({client_id:e.GOOGLE_CLIENT_ID,redirect_uri:u.origin+'/api/auth/callback',response_type:'code',scope:'openid email profile',state,code_challenge:await challenge(verifier),code_challenge_method:'S256',prompt:'select_account'});return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+q,[setCookie(r,'fb_oauth',state+'.'+verifier+'.'+invite+'.'+link,600)])}
export async function callback(r:Request,e:Env){
 const u=new URL(r.url),[state,verifier,invite,link]=cookie(r,'fb_oauth').split('.');
 const failure=(reason:string)=>redirect('/?'+new URLSearchParams({authError:reason,...(/^[a-f0-9]{64}$/.test(invite??'')?{invite}:{})}),[setCookie(r,'fb_oauth','',0)]);
 if(!state||!verifier||state!==u.searchParams.get('state')||!u.searchParams.get('code'))return failure('1');
 const tr=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:e.GOOGLE_CLIENT_ID,client_secret:e.GOOGLE_CLIENT_SECRET,code:u.searchParams.get('code')!,code_verifier:verifier,redirect_uri:u.origin+'/api/auth/callback',grant_type:'authorization_code'})});
 if(!tr.ok)return failure('1');
 const {access_token}=await tr.json() as {access_token:string};
 const pr=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token}});
 if(!pr.ok)return failure('1');
 const p=await pr.json() as {sub:string,email:string,email_verified:boolean,name?:string,picture?:string};
 if(!p.sub||!p.email||p.email_verified!==true)return failure('1');
 const previous=await e.DB.prepare('SELECT id,disabled_at FROM users WHERE google_sub=?').bind(p.sub).first<{id:string;disabled_at:string|null}>();
 if(previous?.disabled_at)return failure('disabled');
 const bootstrap=(e.SUPER_ADMIN_EMAILS??'').split(',').some(x=>x.trim().toLowerCase()===p.email.toLowerCase());
 const reason=invite?await checkInvitation(e,invite,p.email,now()):null;
 if(reason)return failure(reason);
 if(!bootstrap&&!registrationAllowed(e.REGISTRATION_MODE,e.REGISTRATION_ALLOWED_EMAILS,p.email,!!previous,!!invite))return failure('restricted');
 const ts=now(),t=token(),guard=id();
 const statements:D1PreparedStatement[]=[];
 let invitedProject:string|undefined;
 if(invite){
  const h=await hash(invite),email=p.email.toLowerCase();
  const found=await e.DB.prepare(VALID_INVITATION_SQL).bind(h,ts,email).first<{project_id:string}>();
  if(!found)return failure(await checkInvitation(e,invite,p.email,now())??'invalid');
  invitedProject=found.project_id;
  statements.push(e.DB.prepare(INVITE_REGISTRATION_GUARD_SQL).bind(guard,h,ts,email));
 }
 statements.push(e.DB.prepare(`INSERT INTO users(id,google_sub,email,name,avatar,global_role) VALUES(?,?,?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name,avatar=excluded.avatar,global_role=CASE WHEN excluded.global_role='SUPER_ADMIN' AND users.disabled_at IS NULL THEN 'SUPER_ADMIN' ELSE users.global_role END`).bind(id(),p.sub,p.email,p.name??p.email,p.picture??null,bootstrap?'SUPER_ADMIN':'USER'));
 if(invite){const h=await hash(invite);statements.push(e.DB.prepare(INVITE_MEMBERSHIP_SQL).bind(h,p.sub),e.DB.prepare(INVITE_CONSUME_SQL).bind(ts,p.sub,h),e.DB.prepare('DELETE FROM mutation_guards WHERE id=?').bind(guard));}
 statements.push(e.DB.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(ts),e.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) SELECT ?,id,? FROM users WHERE google_sub=?').bind(await hash(t),ts+86400*14,p.sub));
 const old=cookie(r,'fb_session');if(old)statements.push(e.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(old)));
 try{await e.DB.batch(statements)}catch(err){if(String(err).includes('disabled_account'))return failure('disabled');if(invite&&String(err).includes('mutation_conflict'))return failure(await checkInvitation(e,invite,p.email,now())??'invalid');throw err;}
 const [project,ticket]=(link??'').split(':');
 const destination=invitedProject?'/?project='+encodeURIComponent(invitedProject):project&&ticket?'/?project='+encodeURIComponent(project)+'&ticket='+encodeURIComponent(ticket):'/';
 return redirect(destination,[setCookie(r,'fb_oauth','',0),setCookie(r,'fb_session',t,86400*14)]);
}
export async function logout(r:Request,e:Env){const t=cookie(r,'fb_session');if(t)await e.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(t)).run();const res=json({ok:true});res.headers.append('Set-Cookie',setCookie(r,'fb_session','',0));return res}

export async function logoutAll(r:Request,e:Env){const u=await requireUser(r,e);await e.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id).run();const res=json({ok:true});res.headers.append('Set-Cookie',setCookie(r,'fb_session','',0));return res}
