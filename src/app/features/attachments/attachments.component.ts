import {Component,input,signal,effect,inject,DestroyRef} from '@angular/core';
interface Attachment {id:string;filename:string;media_type:string;size:number;uploader:string;uploader_id:string;created_at:string;status:'READY'|'DELETING'}
@Component({selector:'app-attachments',standalone:true,templateUrl:'./attachments.component.html',styleUrl:'./attachments.component.scss'})
export class AttachmentsComponent {
 projectId=input.required<string>();ticketId=input.required<string>();userId=input.required<string>();readonly=input(false);admin=input(false);
 files=signal<Attachment[]>([]);enabled=signal(false);loading=signal(true);busy=signal(false);error=signal('');preview=signal<string|null>(null);confirm=signal<string|null>(null);
 private generation=0;private destroyed=false;
 constructor(){inject(DestroyRef).onDestroy(()=>{this.destroyed=true;this.generation++});effect(()=>{const base=this.base();this.files.set([]);this.preview.set(null);this.confirm.set(null);void this.load(base)})}
 base(){return `/api/projects/${this.projectId()}/tickets/${this.ticketId()}/attachments`}
 url(a:Attachment,preview=false){return this.base()+'/'+a.id+(preview?'?preview=1':'')}
 async load(base=this.base()){const gen=++this.generation;this.loading.set(true);try{const data=await this.request<{enabled:boolean;files:Attachment[]}>(base);if(gen===this.generation){this.enabled.set(data.enabled);this.files.set(data.files)}}catch(e){if(gen===this.generation)this.error.set(this.message(e))}finally{if(gen===this.generation)this.loading.set(false)}}
 private async request<T>(url:string,init?:RequestInit):Promise<T>{const r=await fetch(url,{...init,credentials:'same-origin'});const data=await r.json().catch(()=>null);if(!r.ok)throw new Error(data?.error||`Error ${r.status}`);return data as T}
 private message(e:unknown){return e instanceof Error?e.message:'No se pudo completar la operación'}
 choose(event:Event){const el=event.target as HTMLInputElement;const files=Array.from(el.files||[]);el.value='';void this.upload(files)}
 drop(event:DragEvent){event.preventDefault();void this.upload(Array.from(event.dataTransfer?.files||[]))}
 paste(event:ClipboardEvent){const files=Array.from(event.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'));if(files.length&&this.enabled()&&!this.readonly()&&!this.busy()){event.preventDefault();void this.upload(files)}}
 async upload(files:File[]){if(!files.length||this.readonly()||!this.enabled()||this.busy())return;const base=this.base();this.busy.set(true);this.error.set('');try{for(const f of files){if(this.destroyed||base!==this.base())break;if(f.size>5*1024*1024||!f.size)throw new Error('Cada archivo debe pesar entre 1 byte y 5 MiB.');const type=f.type||(/\.txt$/i.test(f.name)?'text/plain':'');if(!['image/png','image/jpeg','image/webp','image/gif','application/pdf','text/plain'].includes(type))throw new Error('Formato no admitido: '+f.name);const name=f.name||`captura-${Date.now()}.png`;await this.request(base+'?name='+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':type},body:f})}}catch(e){this.error.set(this.message(e))}finally{if(!this.destroyed&&base===this.base()){await this.load(base);this.busy.set(false)}}}
 canDelete(a:Attachment){return !this.readonly()&&(this.admin()||a.uploader_id===this.userId())}
 async remove(a:Attachment){if(this.busy()||!this.canDelete(a))return;this.busy.set(true);this.error.set('');try{await this.request(this.url(a),{method:'DELETE'});this.confirm.set(null);this.preview.set(null)}catch(e){this.error.set(this.message(e))}finally{await this.load();this.busy.set(false)}}
 size(n:number){return n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(0)} KiB`:`${(n/1048576).toFixed(1)} MiB`}
}
