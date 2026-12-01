import {Component,inject,input,output,signal,OnInit} from '@angular/core';
import {ApiService} from '../../core/api.service';
import {TicketType,TYPES} from '../../core/models';
const DEFAULTS:Record<TicketType,string>={STORY:'## Como usuario\n\n## Quiero\n\n## Para\n\n## Criterios de aceptación\n- ',TASK:'## Objetivo\n\n## Actividades\n- \n\n## Criterios de finalización\n',BUG:'## Comportamiento actual\n\n## Pasos para reproducir\n1. \n\n## Resultado esperado\n\n## Ambiente y versión\n',IMPROVEMENT:'## Situación actual\n\n## Mejora propuesta\n\n## Criterios de aceptación\n'};
@Component({selector:'app-ticket-templates',standalone:true,templateUrl:'./ticket-templates.component.html'})
export class TicketTemplatesComponent implements OnInit {
 private api=inject(ApiService);projectId=input.required<string>();admin=input(false);type=input.required<TicketType>();apply=output<string>();values=signal({...DEFAULTS});editing=signal(false);value=signal('');editType=signal<TicketType>('TASK');busy=signal(true);error=signal('');
 async ngOnInit(){try{const {templates}=await this.api.templates(this.projectId());const values={...DEFAULTS};for(const t of templates)values[t.type]=t.description;this.values.set(values)}catch(e){this.error.set(e instanceof Error?e.message:'No se pudieron cargar las plantillas')}finally{this.busy.set(false)}}
 edit(){this.editType.set(this.type());this.value.set(this.values()[this.type()]);this.editing.set(true)}
 async save(){if(this.busy()||!this.admin())return;this.busy.set(true);this.error.set('');try{await this.api.saveTemplate(this.projectId(),this.editType(),this.value());this.values.update(v=>({...v,[this.editType()]:this.value()}));this.editing.set(false)}catch(e){this.error.set(e instanceof Error?e.message:'No se pudo guardar')}finally{this.busy.set(false)}}
}
