import {Component,computed,input} from '@angular/core';
// Escape source before applying a deliberately small Markdown subset; Angular also sanitizes innerHTML.
export function markdown(source:string):string {
 const escaped=source.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const inline=(s:string)=>s.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
 return escaped.split('\n').map(line=>{
  const h=line.match(/^(#{1,3})\s+(.*)$/);if(h)return `<h${h[1].length+2}>${inline(h[2])}</h${h[1].length+2}>`;
  if(/^[-*] /.test(line))return `<div>• ${inline(line.slice(2))}</div>`;
  return line?`<div>${inline(line)}</div>`:'<br>';
 }).join('');
}
@Component({selector:'app-markdown-preview',standalone:true,template:'<div class="markdown-content" [innerHTML]="html()"></div>'})
export class MarkdownPreviewComponent {source=input('');html=computed(()=>markdown(this.source()));}
