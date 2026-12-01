export interface GitHubLink {kind:'COMMIT'|'PR';externalId:string;title:string;branch:string;status:string;eventAt:string;numbers:number[]}
export function references(code:string, text:string):number[]{
 const escaped=code.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const re=new RegExp('(?:^|[^a-z0-9])'+escaped+'-([1-9][0-9]{0,8})(?![a-z0-9])','gi');
 return [...new Set(Array.from(text.matchAll(re),m=>Number(m[1])))];
}
const string=(v:unknown)=>typeof v==='string'?v:'';
const date=(v:unknown)=>{const s=string(v);return Number.isFinite(Date.parse(s))?new Date(s).toISOString():''};
// GitHub payload is untrusted even after signature verification; accept only expected identifiers.
export function eventLinks(event:string,p:any,code:string):GitHubLink[]{
 if(event==='push' && typeof p.ref==='string' && p.ref.startsWith('refs/heads/') && !p.deleted && Array.isArray(p.commits)){
  return p.commits.flatMap((c:any)=>{if(!c||!/^([a-f0-9]{40})$/i.test(string(c.id)))return [];const title=string(c.message),eventAt=date(c.timestamp);if(!eventAt)return [];return [{kind:'COMMIT' as const,externalId:c.id.toLowerCase(),title:title.split('\n')[0].slice(0,500),branch:p.ref.slice(11,311),status:'PUSHED',eventAt,numbers:references(code,title)}]});
 }
 if(event==='pull_request'&&['opened','reopened','closed','synchronize','edited','ready_for_review','converted_to_draft'].includes(p.action)){
  const pr=p.pull_request;if(!pr||!Number.isSafeInteger(pr.number)||pr.number<1)return [];
  const title=string(pr.title),branch=string(pr.head?.ref),eventAt=date(pr.updated_at);if(!eventAt)return [];
  return [{kind:'PR',externalId:String(pr.number),title:title.slice(0,500),branch:branch.slice(0,300),status:pr.merged===true?'MERGED':pr.state==='closed'?'CLOSED':pr.draft?'DRAFT':'OPEN',eventAt,numbers:references(code,title+'\n'+string(pr.body)+'\n'+branch)}];
 }
 return [];
}
const encoder=new TextEncoder();
async function key(secret:string){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
export async function deriveSecret(master:string,id:string){const bytes=await crypto.subtle.sign('HMAC',await key(master),encoder.encode('flowboard:github:v1:'+id));return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');}
export async function validSignature(secret:string,raw:ArrayBuffer,signature:string){if(!/^sha256=[a-f0-9]{64}$/i.test(signature))return false;const bytes=Uint8Array.from(signature.slice(7).match(/../g)!,v=>parseInt(v,16));return crypto.subtle.verify('HMAC',await key(secret),bytes,raw);}
