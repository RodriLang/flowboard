import {Component,input,inject,effect,signal} from '@angular/core';
import {ApiService} from '../../core/api.service';
import type {GitHubLink} from './github.component';
@Component({selector:'app-github-ticket',standalone:true,template:`<section class="editor-form"><h3>Desarrollo · GitHub</h3>@if(error()){<small class="error">{{error()}}</small>}@else if(loading()){<small class="muted">Cargando actividad…</small>}@else{@for(l of links();track l.repository_id+':'+l.kind+':'+l.external_id){<div><a [href]="url(l)" target="_blank" rel="noopener noreferrer">{{l.kind==='PR'?'PR #'+l.external_id:'Commit '+l.external_id.slice(0,7)}} · {{l.title}}</a><br><small class="muted">{{l.full_name}} · {{l.status}} · {{l.branch}}</small></div>}@empty{<small class="muted">Sin actividad vinculada.</small>}}<button type="button" class="subtle" (click)="load(projectId(),number())">Actualizar actividad</button></section>`})
export class GitHubTicketComponent {
 projectId=input.required<string>();number=input.required<number>();private api=inject(ApiService);private generation=0;links=signal<GitHubLink[]>([]);loading=signal(true);error=signal('');
 constructor(){effect(()=>{const p=this.projectId(),n=this.number();void this.load(p,n);});}
 async load(p:string,n:number){const g=++this.generation;this.loading.set(true);this.error.set('');this.links.set([]);try{const d=await this.api.github(p,n);if(g===this.generation)this.links.set(d.links);}catch(e){if(g===this.generation)this.error.set(e instanceof Error?e.message:'No se pudo consultar GitHub');}finally{if(g===this.generation)this.loading.set(false);}}
 url(l:GitHubLink){return 'https://github.com/'+l.full_name+(l.kind==='PR'?'/pull/':'/commit/')+l.external_id;}
}
