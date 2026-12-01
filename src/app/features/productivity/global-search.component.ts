import {CdkTrapFocus} from '@angular/cdk/a11y';
import {Component,inject,output,signal,OnDestroy} from '@angular/core';
import {ApiService} from '../../core/api.service';
import {AssignedTicket} from '../../core/models';
@Component({selector:'app-global-search',standalone:true,imports:[CdkTrapFocus],templateUrl:'./global-search.component.html'})
export class GlobalSearchComponent implements OnDestroy {
 private api=inject(ApiService); private sequence=0; private timer?:ReturnType<typeof setTimeout>;
 close=output<void>(); selected=output<AssignedTicket>(); query=signal(''); rows=signal<AssignedTicket[]>([]); error=signal(''); busy=signal(false); truncated=signal(false);
 change(value:string){this.query.set(value);clearTimeout(this.timer);const seq=++this.sequence;this.rows.set([]);this.error.set('');this.truncated.set(false);this.busy.set(value.trim().length>=2);if(!this.busy())return;this.timer=setTimeout(()=>void this.search(value.trim(),seq),250)}
 private async search(q:string,seq:number){try{const result=await this.api.search(q);if(seq===this.sequence){this.rows.set(result.tickets);this.truncated.set(result.truncated)}}catch(e){if(seq===this.sequence)this.error.set(e instanceof Error?e.message:'No se pudo buscar')}finally{if(seq===this.sequence)this.busy.set(false)}}
 ngOnDestroy(){clearTimeout(this.timer);++this.sequence}
}
