import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export function validateStaging(c,production){
 const require=(ok,message)=>{if(!ok)throw new Error(message)};
 require(c.name==='flowboard-staging'&&c.name!==production.name,'Nombre de Worker de staging inválido');
 require(!c.env&&!c.routes&&!c.route&&!c.account_id,'Usar configuración de staging independiente, sin rutas personalizadas');
 const d=c.d1_databases?.[0],b=c.r2_buckets?.[0];
 require(c.d1_databases?.length===1&&d.binding==='DB'&&d.database_name==='flowboard-staging'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(d.database_id),'Configurar ID real de D1 staging');
 require(d.migrations_dir==='migrations'&&d.remote===false,'Configuración D1 incorrecta');
 require(!(production.d1_databases??[]).some(x=>x.database_id?.toLowerCase()===d.database_id.toLowerCase()||x.database_name===d.database_name),'D1 coincide con producción');
 require(c.r2_buckets?.length===1&&b.binding==='ATTACHMENTS'&&b.bucket_name==='flowboard-staging-attachments'&&b.remote===false,'Bucket staging incorrecto');
 require(!(production.r2_buckets??[]).some(x=>x.bucket_name===b.bucket_name),'R2 coincide con producción');
 require(typeof c.vars?.GOOGLE_CLIENT_ID==='string'&&/^[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(c.vars.GOOGLE_CLIENT_ID)&&c.vars.GOOGLE_CLIENT_ID!==production.vars?.GOOGLE_CLIENT_ID,'Configurar cliente OAuth independiente');
 require(c.main==='worker/index.ts'&&c.assets?.directory==='./dist/flowboard/browser'&&c.assets?.binding==='ASSETS','Entrypoint o assets incorrectos');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
 const config='wrangler.staging.json';const c=JSON.parse(readFileSync(config,'utf8'));
 // Wrangler uses JSONC; TypeScript is already a project dependency.
 const ts=(await import('typescript')).default;
 const raw=readFileSync('wrangler.jsonc','utf8');const parsed=ts.parseConfigFileTextToJson('wrangler.jsonc',raw);
 if(parsed.error||!parsed.config)throw new Error('No se pudo leer la configuración principal');
 validateStaging(c,parsed.config);
 const mode=process.argv[2];const commands={list:['d1','migrations','list','DB','--remote'],migrate:['d1','migrations','apply','DB','--remote'],deploy:['deploy'],secret:['secret','put','GOOGLE_CLIENT_SECRET']};
 if(mode==='check'){console.log('Configuración de staging válida');}else{
 if(!Object.hasOwn(commands,mode))throw new Error('Operación desconocida');
 const result=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...commands[mode],'--config',config],{stdio:'inherit'});if(result.error)throw result.error;process.exitCode=result.status??1;
 }
 }catch(e){console.error(e.message);process.exitCode=1;}
}
