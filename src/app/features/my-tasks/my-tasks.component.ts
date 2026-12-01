import {Component,computed,inject,OnInit,output,signal} from '@angular/core';
import {ApiService} from '../../core/api.service';
import {AssignedTicket,PRIORITIES,TYPES} from '../../core/models';
@Component({selector:'app-my-tasks',standalone:true,templateUrl:'./my-tasks.component.html'})
export class MyTasksComponent implements OnInit {
 private api=inject(ApiService); open=output<AssignedTicket>(); rows=signal<AssignedTicket[]>([]); loading=signal(true); error=signal(''); query=signal(''); project=signal('all'); priority=signal('all'); priorities=PRIORITIES; types=TYPES;
 projects=computed(()=>[...new Map(this.rows().map(t=>[t.project_id,{id:t.project_id,name:t.project_name,code:t.project_code}])).values()]);
 visible=computed(()=>this.rows().filter(t=>(this.project()==='all'||this.project()===t.project_id)&&(this.priority()==='all'||this.priority()===t.priority)&&`${t.project_code}-${t.number} ${t.title} ${t.column_name}`.toLowerCase().includes(this.query().trim().toLowerCase())));
 ngOnInit(){void this.load()}
 async load(){this.loading.set(true);this.error.set('');try{this.rows.set((await this.api.myTasks()).tickets)}catch(e){this.error.set(e instanceof Error?e.message:'No se pudieron cargar las tareas')}finally{this.loading.set(false)}}
}
