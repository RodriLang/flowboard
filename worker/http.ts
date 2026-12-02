export interface Env {DB:D1Database; ATTACHMENTS?:R2Bucket; ASSETS:Fetcher; GOOGLE_CLIENT_ID:string; GOOGLE_CLIENT_SECRET:string; GITHUB_WEBHOOK_MASTER_SECRET?:string; REGISTRATION_MODE?:string; REGISTRATION_ALLOWED_EMAILS?:string; SUPER_ADMIN_EMAILS?:string}
export class HttpError extends Error {readonly status:number;constructor(status:number,message:string){super(message);this.status=status}}
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export const fail=(status:number,message:string):never=>{throw new HttpError(status,message)};
export const id=()=>crypto.randomUUID();
export const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
export async function hash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('')}
export const cookie=(r:Request,key:string)=>r.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(key+'='))?.slice(key.length+1)??'';
export const setCookie=(r:Request,key:string,value:string,age:number)=>`${key}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(r.url).protocol==='https:'?'; Secure':''}`;
export async function readBytes(r:Request,max:number):Promise<Uint8Array<ArrayBuffer>> {
 const declared=r.headers.get('Content-Length');if(declared!==null&&Number(declared)>max)return fail(413,'Solicitud demasiado grande');
 const reader=r.body?.getReader();if(!reader)return new Uint8Array(0);
 const chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel().catch(()=>{});return fail(413,'Solicitud demasiado grande')}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength}return bytes;
}
export async function body(r:Request):Promise<Record<string,unknown>> {
 if(r.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return fail(415,'Se requiere JSON');
 const raw=await readBytes(r,160000);let v:unknown;
 try{const decoded=new TextDecoder('utf-8',{ fatal: true, ignoreBOM: false }).decode(raw);if(decoded.length>40000)return fail(413,'Solicitud demasiado grande');v=JSON.parse(decoded)}catch(err){if(err instanceof HttpError)throw err;return fail(400,'JSON inválido')}
 if(!v||typeof v!=='object'||Array.isArray(v))return fail(400,'Datos inválidos');return v as Record<string,unknown>;
}
export function secureResponse(response:Response,api:boolean):Response {
 const headers=new Headers(response.headers);
 headers.set('X-Content-Type-Options','nosniff');headers.set('X-Frame-Options','DENY');headers.set('Referrer-Policy','no-referrer');
 headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 if(api){headers.set('Cache-Control','private, no-store');headers.set('Cross-Origin-Resource-Policy','same-origin');}
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
export function str(v:unknown,max:number,min=1):string {if(typeof v!=='string'||v.trim().length<min||v.length>max)return fail(400,'Campo inválido');return v.trim()}
export function choice<T extends string>(v:unknown,values:readonly T[]):T {if(!values.includes(v as T))return fail(400,'Opción inválida');return v as T}
export const now=()=>Math.floor(Date.now()/1000);
