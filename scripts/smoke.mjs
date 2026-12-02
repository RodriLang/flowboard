// Non-destructive checks against an explicitly supplied local or staging URL.
const base=new URL(process.argv[2]||'http://localhost:8787');
if(!['http:','https:'].includes(base.protocol)||base.username||base.password||base.pathname!=='/'||base.search||base.hash)throw new Error('Indicar URL base sin credenciales ni rutas');
const check=(ok,message)=>{if(!ok)throw new Error(message);console.log('OK '+message)};
const get=(path,options={})=>fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(10000),...options});
const home=await get('/');check(home.status===200&&home.headers.get('content-type')?.includes('text/html'),'Página inicial HTML');
const me=await get('/api/me');check(me.status===200&&(await me.json()).user===null,'Sesión anónima');check(me.headers.get('cache-control')?.includes('no-store'),'API privada sin caché');
for(const path of ['/api/projects','/api/my-tasks','/api/search?q=test','/api/global-administration','/api/global-administration/storage-diagnostics','/api/global-administration/health']){const r=await get(path);check(r.status===401,`Acceso anónimo rechazado: ${path}`)}
const origin=await get('/api/auth/logout',{method:'POST',headers:{Origin:'https://invalid.example'}});check(origin.status===403,'Origen externo rechazado');
console.log('Smoke test anónimo completado. No verifica permisos entre usuarios autenticados.');
