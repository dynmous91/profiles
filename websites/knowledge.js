'use strict';
const $ = q => document.querySelector(q);
const topics=window.KNOWLEDGE_TOPICS,sources=window.KNOWLEDGE_SOURCES;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categoryNames=[...new Set(topics.map(t=>t.category))];
const topicURL=id=>'knowledge.html?topic='+encodeURIComponent(id);
const categoryURL=c=>'knowledge.html?category='+encodeURIComponent(c);
const statusClass=t=>t.status.includes('Learning')||t.status.includes('Proposed')?'learning':'applied';
const params=new URLSearchParams(location.search);
const topicID=params.get('topic');
const topic=topics.find(t=>t.id===topicID);
function showCatalog(){
 const filters=$('#knowledge-filter');
 for(const name of categoryNames){const option=document.createElement('option');option.value=name;option.textContent=name;filters.appendChild(option);}
 const category=params.get('category');if(categoryNames.includes(category))filters.value=category;
 const initialQuery=params.get('q');if(initialQuery)$('#knowledge-search').value=initialQuery;
 function draw(){
  const q=$('#knowledge-search').value.toLowerCase().trim(), category=filters.value;
  const matching=topics.filter(t=>(category==='All'||t.category===category)&&[t.title,t.category,t.status,t.main,t.benefit,t.example,t.tradeoff,...t.flow].join(' ').toLowerCase().includes(q));
  $('#knowledge-count').textContent=matching.length+' of '+topics.length+' topics';
  $('#knowledge-grid').innerHTML=matching.map(t=>`<article class="knowledge-card"><div class="knowledge-card-meta"><span class="project-domain">${esc(t.category)}</span><span class="knowledge-status ${statusClass(t)}">${esc(t.status)}</span></div><h3><a href="${topicURL(t.id)}">${esc(t.title)}</a></h3><p>${esc(t.main)}</p><div class="knowledge-card-benefit"><strong>Why it matters</strong><p>${esc(t.benefit)}</p></div><a class="text-link" href="${topicURL(t.id)}">Explore concept →</a></article>`).join('')||'<p class="empty">No matching topics. Change the category or try a different search.</p>';
 }
 $('#knowledge-search').addEventListener('input',draw);filters.addEventListener('change',draw);draw();
}
function showDetail(t){
 $('#knowledge-catalog').hidden=true;$('#knowledge-detail').hidden=false;
 $('#knowledge-title').textContent=t.title;$('#knowledge-category').textContent=t.category.toUpperCase();$('#knowledge-intro').textContent=t.status;
 $('#knowledge-back').href=categoryURL(t.category);$('#knowledge-back').textContent='← '+t.category;
 document.title=t.title+' — Engineering Knowledge';
 const related=topics.filter(x=>x.category===t.category&&x.id!==t.id).slice(0,3);
 const intuition=window.KNOWLEDGE_INTUITION[t.id];
 const [scenario,...illustration]=intuition;
 const takeaway=illustration.pop(), stages=illustration;
 const stageNames=['Before / input','What happens','After / result'];
 const visuals=stages.map(([title,rows],i)=>`<article class="intuition-stage stage-${i+1}" aria-label="${stageNames[i]}"><header><span class="intuition-stage-type">${stageNames[i]}</span><h3>${esc(title)}</h3></header><ul>${rows.map(row=>'<li>'+esc(row.trim())+'</li>').join('')}</ul></article>${i<stages.length-1?'<span class="intuition-arrow" aria-hidden="true">→</span>':''}`).join('');
 const steps=t.flow.map((step,i)=>esc(step)+(i<t.flow.length-1?' → ':'')).join('');
 const sourceLinks=t.sources.map(id=>sources[id]).filter(Boolean).map(x=>`<a class="knowledge-source" href="${esc(x.href)}" ${x.href.startsWith('https:')?'target="_blank" rel="noopener"':''}>${esc(x.label)} ↗</a>`).join('');
 $('#knowledge-detail').innerHTML=`<div class="knowledge-detail-grid"><article class="knowledge-detail-body">
 <section class="knowledge-detail-section intuition-section"><p class="eyebrow">INTUITION</p><h2>See how it works.</h2><p class="intuition-scenario">${esc(scenario)}</p>
 <figure class="intuition-figure"><div class="intuition-stages">${visuals}</div><figcaption>Educational illustration · simplified example data</figcaption></figure>
 <div class="intuition-takeaway"><strong>Key idea</strong><p>${esc(takeaway)}</p></div>
 </section>
 <section class="knowledge-detail-section"><p class="eyebrow">MAIN POINT</p><h2>What it is</h2><p>${esc(t.main)}</p><details class="technical-flow"><summary>Technical workflow</summary><p>${steps}</p></details></section>
 <section class="knowledge-detail-section"><p class="eyebrow">SPECIFIC BENEFIT</p><h2>Why use it?</h2><p>${esc(t.benefit)}</p><div class="knowledge-example"><h3>Project evidence / example</h3><p>${esc(t.example)}</p></div></section>
 <section class="knowledge-detail-section"><h2>Trade-offs & limitations</h2><p>${esc(t.tradeoff)}</p></section></article>
 <aside class="knowledge-detail-aside"><div class="panel"><h3>Evidence & references</h3><p class="fineprint">Portfolio evidence and learning references are distinguished by the topic status.</p>${sourceLinks}</div>${related.length?'<div class="panel"><h3>Related concepts</h3>'+related.map(r=>'<a href="'+topicURL(r.id)+'">'+esc(r.title)+' →</a>').join('')+'</div>':''}<a class="button knowledge-return" href="${categoryURL(t.category)}">← Explore more topics</a></aside></div>`;

}
if(topicID&&topic){showDetail(topic);}else if(topicID){$('#knowledge-title').textContent='Topic not found';$('#knowledge-intro').textContent='Browse the knowledge catalog to find a related topic.';showCatalog();}else{showCatalog();}
