'use strict';
const $ = (q, root = document) => root.querySelector(q);
const data = window.PORTFOLIO_DATA;
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// A small, escaping-first renderer for the Markdown subset present in the source reports.
function safeHref(target, source){try{const url=new URL(target,new URL(source,location.href));return ['file:','http:','https:'].includes(url.protocol)?url.href:'#';}catch{return '#';}}
function inline(s,source){
 const tokens=[];const stash=html=>{tokens.push(html);return '\u0001'+(tokens.length-1)+'\u0002';};
 let out=String(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,name,url)=>stash('<a target="_blank" rel="noopener" href="'+esc(safeHref(url,source))+'">'+esc(name)+'</a>'));
 out=out.replace(/`([^`]+)`/g,(_,code)=>stash('<code>'+esc(code)+'</code>'));
 return esc(out).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\u0001(\d+)\u0002/g,(_,i)=>tokens[Number(i)]);
}
function markdown(raw,source){
 const lines=raw.split(/\r?\n/);let html='',i=0;
 const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
 const block=line=>/^\s*(#{1,6} |[-*] |\d+\. |```|\||---\s*$)/.test(line);
 while(i<lines.length){
  const line=lines[i];if(!line.trim()){i++;continue;}
  if(line.startsWith('```')){const language=line.slice(3).trim().toLowerCase(),arr=[];i++;while(i<lines.length&&!lines[i].startsWith('```'))arr.push(lines[i++]);i++;const content=arr.join('\n');if(language==='mermaid'){const diagramKind=content.startsWith('sequenceDiagram')?'Sequence diagram':content.startsWith('erDiagram')?'Entity relationship diagram':content.startsWith('stateDiagram')?'State diagram':'Flowchart';html+='<figure class="diagram-figure"><div class="diagram-controls"><span>'+diagramKind+'</span><div class="diagram-zoom-controls" role="group" aria-label="Diagram zoom controls"><button class="diagram-zoom-out" type="button" aria-label="Zoom out" title="Zoom out" disabled>−</button><output class="diagram-zoom-level" aria-live="polite">100%</output><button class="diagram-zoom-in" type="button" aria-label="Zoom in" title="Zoom in" disabled>+</button><button class="diagram-fit" type="button" title="Reset to fit width" disabled>Fit</button></div></div><div class="diagram-viewport" tabindex="0" aria-label="Diagram viewer. Drag to pan when zoomed; Control or Command and scroll to zoom." title="Drag to pan · Ctrl or Cmd + scroll to zoom"><div class="diagram-image" data-diagram="'+esc(content)+'" aria-live="polite"><p>Rendering diagram…</p></div></div></figure>';}else{html+='<pre><code>'+esc(content)+'</code></pre>';}continue;}
  const heading=line.match(/^(#{1,6})\s+(.+)/);if(heading){let n=Math.min(6,heading[1].length);html+='<h'+n+'>'+inline(heading[2],source)+'</h'+n+'>';i++;continue;}
  if(/^---\s*$/.test(line)){html+='<hr>';i++;continue;}
  if(line.trim().startsWith('|')&&i+1<lines.length&&/^\s*\|[\s:\-|]+$/.test(lines[i+1])){const header=cells(line);i+=2;html+='<div class="table-wrap"><table><thead><tr>'+header.map(x=>'<th scope="col">'+inline(x,source)+'</th>').join('')+'</tr></thead><tbody>';while(i<lines.length&&lines[i].trim().startsWith('|'))html+='<tr>'+cells(lines[i++]).map(x=>'<td>'+inline(x,source)+'</td>').join('')+'</tr>';html+='</tbody></table></div>';continue;}
  const list=line.match(/^\s*([-*]|\d+\.)\s+(.+)/);if(list){const ordered=/\d/.test(list[1]),tag=ordered?'ol':'ul';html+='<'+tag+'>';while(i<lines.length){const item=lines[i].match(/^\s*([-*]|\d+\.)\s+(.+)/);if(!item||/\d/.test(item[1])!==ordered)break;html+='<li>'+inline(item[2],source)+'</li>';i++;}html+='</'+tag+'>';continue;}
  const para=[line];i++;while(i<lines.length&&lines[i].trim()&&!block(lines[i]))para.push(lines[i++]);html+='<p>'+para.map(x=>inline(x,source)).join('<br>')+'</p>';
 }
 return html;
}
// Render the original Mermaid syntax locally, preserving all nodes, links and labels.
let diagramGeneration=0, diagramId=0;
const diagramEngine=globalThis.mermaid;
if(diagramEngine){diagramEngine.initialize({startOnLoad:false,securityLevel:'strict',theme:'base',htmlLabels:false,themeVariables:{fontFamily:'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',fontSize:'14px',primaryColor:'#e3f3eb',primaryTextColor:'#16362f',primaryBorderColor:'#609e8a',lineColor:'#56776c',secondaryColor:'#e8eef6',tertiaryColor:'#f4f7f4',background:'#fff',clusterBkg:'#f5f8f6',clusterBorder:'#b7ccc2',actorBkg:'#e3f3eb',actorBorder:'#609e8a',actorTextColor:'#16362f',signalColor:'#31594e',signalTextColor:'#16362f'},flowchart:{curve:'basis',htmlLabels:false,useMaxWidth:false},sequence:{useMaxWidth:false},er:{useMaxWidth:false},state:{useMaxWidth:false}});}
// Relative to fit width, so responsive layouts stay fitted automatically.
function setupDiagramViewer(figure,svg){
 const viewport=figure.querySelector('.diagram-viewport');
 const level=figure.querySelector('.diagram-zoom-level');
 const minus=figure.querySelector('.diagram-zoom-out'),plus=figure.querySelector('.diagram-zoom-in'),fit=figure.querySelector('.diagram-fit');
 const min=.25,max=4;
 let zoom=1,drag=null;
 svg.style.maxWidth='none';svg.style.height='auto';
 function apply(next,anchor){
  next=Math.max(min,Math.min(max,Math.round(next*100)/100));
  const old=svg.getBoundingClientRect(),vr=viewport.getBoundingClientRect();
  const point=anchor||{x:vr.left+vr.width/2,y:vr.top+vr.height/2};
  const rx=old.width?(point.x-old.left)/old.width:.5;
  const ry=old.height?(point.y-old.top)/old.height:.5;
  zoom=next;
  svg.style.width=(zoom*100)+'%';
  figure.classList.toggle('diagram-zoomed',zoom>1);
  figure.classList.toggle('diagram-centered',zoom<=1);
  level.textContent=Math.round(zoom*100)+'%';
  minus.disabled=zoom<=min;plus.disabled=zoom>=max;fit.disabled=zoom===1;
  const updated=svg.getBoundingClientRect();
  if(zoom>1){viewport.scrollLeft+=updated.left+rx*updated.width-point.x;viewport.scrollTop+=updated.top+ry*updated.height-point.y;}
  else{viewport.scrollLeft=0;viewport.scrollTop=0;}
 }
 minus.addEventListener('click',()=>apply(zoom-.25));
 plus.addEventListener('click',()=>apply(zoom+.25));
 fit.addEventListener('click',()=>apply(1));
 viewport.addEventListener('wheel',event=>{
  if(!event.ctrlKey&&!event.metaKey)return;
  event.preventDefault();apply(zoom+(event.deltaY<0?.25:-.25),{x:event.clientX,y:event.clientY});
 },{passive:false});
 viewport.addEventListener('pointerdown',event=>{
  if(zoom<=1||event.pointerType==='touch'||event.button!==0)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
  viewport.setPointerCapture?.(event.pointerId);figure.classList.add('diagram-dragging');event.preventDefault();
 });
 viewport.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  viewport.scrollLeft=drag.left-(event.clientX-drag.x);viewport.scrollTop=drag.top-(event.clientY-drag.y);
 });
 function endDrag(event){if(drag&&drag.id===event.pointerId){drag=null;figure.classList.remove('diagram-dragging');}}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(type,endDrag);
 viewport.addEventListener('keydown',event=>{
  if(event.key==='+'||event.key==='='){event.preventDefault();apply(zoom+.25);}
  else if(event.key==='-'){event.preventDefault();apply(zoom-.25);}
  else if(event.key==='0'){event.preventDefault();apply(1);}
 });
 apply(1);
}
async function renderDiagrams(root){
 const generation=++diagramGeneration;
 const diagrams=[...root.querySelectorAll('[data-diagram]')];
 for(const container of diagrams){
  if(generation!==diagramGeneration||!container.isConnected)return;
  const figure=container.closest('.diagram-figure');
  try{
   if(!diagramEngine)throw new Error('Diagram renderer is unavailable.');
   // Mermaid temporarily attaches measurement nodes to the document during rendering.
   const result=await diagramEngine.render('portfolio-diagram-'+(++diagramId),container.dataset.diagram);
   if(generation!==diagramGeneration||!container.isConnected)return;
   container.innerHTML=result.svg;
   const svg=container.querySelector('svg');
   if(!svg)throw new Error('No diagram image returned.');
   svg.setAttribute('role','img');svg.setAttribute('aria-label',container.dataset.diagram.split('\n')[0].split(' ')[0]+' diagram');
   setupDiagramViewer(figure,svg);
  }catch(error){
   if(generation!==diagramGeneration||!container.isConnected)return;
   container.innerHTML='<p class="diagram-error" role="status">This diagram could not be rendered. Open the original document for its source.</p>';
   figure.querySelector('.diagram-zoom-controls').hidden=true;console.warn('Diagram rendering failed',error);
  }
 }
}

const params=new URLSearchParams(location.search);
const id=params.get('id');
const report=Object.hasOwn(data.reports,id)?data.reports[id]:null;
const destinations={journey:'journey',research:'research','research-big-data':'research','research-diabetes':'research',certifications:'credentials',market:'work',vehicle:'work',food:'work',deployment:'work'};
const sectionNames={work:'Selected work',journey:'Experience',research:'Research',credentials:'Credentials',library:'Documents'};
const requestedSection=params.get('from');
const origin=Object.hasOwn(sectionNames,requestedSection)?requestedSection:(report?destinations[id]:null)||'library';
const back='index.html#'+origin;
$('#report-back').href=back;
$('#report-back').textContent='← '+sectionNames[origin];
$('#report-return').href=back;
if(report){
 document.title=report.title+' — Saputra Ari Wijaya';
 $('#reader-title').textContent=report.title;
 $('#reader-source').href=report.originalHref||report.href;
 $('#reader-source').textContent=report.originalLabel||'Open original Markdown ↗';
 const article=$('#reader-content');
 article.innerHTML=markdown(report.markdown,report.href);
 const heading=article.querySelector('h1');
 if(heading?.textContent.trim()===report.title.trim())heading.remove();
 const sections=[...article.querySelectorAll('h2')];
 if(sections.length){
  const list=$('#report-contents');
  sections.forEach((heading,i)=>{heading.id='section-'+(i+1);const a=document.createElement('a');a.href='#'+heading.id;a.textContent=heading.textContent;list.appendChild(a);});
  if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){list.querySelectorAll('a').forEach(a=>a.classList.toggle('active',a.hash==='#'+entry.target.id));}}},{rootMargin:'-10% 0px -65% 0px'});sections.forEach(h=>observer.observe(h));}
 }else{$('#report-sidebar').hidden=true;$('#report-layout').classList.add('no-sidebar');}
 $('#reader-print').addEventListener('click',()=>window.print());
 renderDiagrams(article);
}else{
 document.title='Report not found — Saputra Ari Wijaya';
 $('#reader-title').textContent='Report not found';
 $('#reader-source').hidden=true;$('#reader-print').hidden=true;$('#report-sidebar').hidden=true;$('#report-layout').classList.add('no-sidebar');
 $('#reader-content').innerHTML='<p>This report is unavailable. <a href="index.html#library">Browse the document library instead.</a></p>';
}
