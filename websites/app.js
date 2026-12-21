'use strict';
const $ = (q, root = document) => root.querySelector(q);
const data = window.PORTFOLIO_DATA;
const projects = [
 {id:'market', title:'Real-time Multi-Exchange Market Data', domain:'Backend · Streaming', groups:['Backend','Data Engineering','DevOps'], status:'Local prototype · real feeds', theme:'green', flow:['Exchange feeds','Normalize & recover','Live API + history'], description:'A resilient price aggregation service with normalized quotes, live delivery and durable second-level historical records across three exchanges.', proof:[['480 ms','Delivery p95 · earlier capacity test'],['124/124','Latest functional regression']], tags:['Rust','Tokio','PostgreSQL','SSE','WebSocket'], repo:'coin-market-data'},
 {id:'vehicle', title:'Connected Vehicle Analytics', domain:'Backend · IoT data', groups:['Backend','Data Engineering','DevOps'], status:'Local · simulated telemetry', theme:'blue', flow:['Vehicle telemetry','Server + worker','Trips & analytics'], description:'Streaming and batch ingestion that reconstructs vehicle trips, reconciles delayed events, and serves owner-specific driving insights.', proof:[['1.35M','Readings stored · 15 min quiet-host test'],['64/64','Local QA scenarios passed']],tags:['Rust','PostgreSQL','Parquet','DuckDB','k6'],repo:'vehicle-streaming'},
 {id:'food', title:'Local AI Meal Planning', domain:'AI · Data engineering',groups:['Backend','Data Engineering','AI','DevOps'],status:'Local demo · acceptance on hold',theme:'peach',flow:['Recipe catalog','Local AI + rules','Meals & groceries'],description:'A hybrid local-LLM planner with constrained retrieval, deterministic validation, recipe synchronization, and accurate grocery aggregation.',proof:[['6.56 s','3-day planning p95 · reference test'],['78%','Intent accuracy · below 90% target']],tags:['Rust','Python','Qwen','LangGraph','llama.cpp'],repo:'ai-food-creative'},
 {id:'deployment',title:'Shared Deployment & Observability',domain:'DevOps · SRE',groups:['DevOps'],status:'Local integrations',theme:'purple',flow:['Three services','Metrics & logs','Deploy + recover'],description:'Reusable infrastructure for deployments, health checks, structured logging, application dashboards, verified backups and rollback.',proof:[['3','Locally integrated applications'],['8 s','Vehicle rollback · local test']],tags:['Docker Compose','Grafana','Prometheus','Loki','Alloy'],repo:'deployments-experience'}
];
const expertise = [
 ['⌘','Backend engineering','REST APIs, microservices, transaction processing, gRPC, authorization and clean architectural boundaries.'],
 ['≋','Data engineering','ETL/ELT, event streams, ingestion, normalization, data quality, reconciliation and SQL performance.'],
 ['✳','Applied AI','LLM integration, knowledge graphs, local inference, retrieval, structured outputs and evaluation safeguards.'],
 ['◈','Cloud & DevOps','AWS S3/IAM, Docker, CI/CD, infrastructure as code, observable services and recoverability.'],
 ['⊕','Secure engineering','RBAC, SSO, 2FA, least privilege, application security and authorized assessment.'],
 ['↔','Business-facing delivery','Requirements discovery, architecture documentation, stakeholder communication, code review and demos.']
];
const jobs = [
 ['Jul 2026 – present','Node+','Backend Engineer','Modernizing enterprise backend services with Python and Laravel, phased SQL migrations, secure AI integration and knowledge graphs.'],
 ['Aug 2025 – Jul 2026','Padepokan Tujuh Sembilan','Data engineering work','Built multi-source Python/SQL ETL for workforce and project data across Jira, ClickUp, Excel and CV documents; normalized schemas and synchronized systems.'],
 ['Apr 2023 – Jun 2026','MAXSOL.ID','Backend & Data Engineer','Delivered enterprise integrations and vehicle-data ETL for Mitsubishi, along with CMS synchronization and enterprise platform work. Worked directly with stakeholders and engineering teams.'],
 ['May 2022 – Oct 2022','The Spark Group Asia','Backend Developer · project engagement','Designed Go microservices with Clean Architecture and gRPC; handled low-downtime migrations and Zoom API integration.'],
 ['May 2022 – Oct 2022','PT Emifly Teknologi Solusi','Backend Developer · project engagement','Implemented AWS S3 media workflows, REST APIs, gift-processing transactions and reporting queries.'],
 ['Jun 2021 – Apr 2023','Coinjoss Datautama','Backend Developer','Built real-time ticker integrations, market analytics, staking and exchange transaction systems; implemented Redis-backed 2FA, access controls and mobile API contracts.']
];
const research = [
 {id:'research-big-data',area:'DISTRIBUTED SYSTEMS', title:'Comparative performance of data processing technologies', description:'Benchmarked Google Apps Script, Spark, Flink and Dask across six data volumes, revealing how scaling shifts bottlenecks toward output I/O.', number:'1 million', label:'Largest tested record count · synthetic benchmark', tags:['Spark','Flink','Dask','Batch processing'], href:'../paper/big_data.pdf'},
 {id:'research-diabetes',area:'EXPLAINABLE MACHINE LEARNING', title:'Patient-grouped validation and SHAP stability',description:'Investigated diabetes readmission prediction using patient-aware validation, XGBoost, logistic regression, class weighting and prediction-time feature audits.',number:'99,343',label:'Eligible encounters · retrospective research',tags:['XGBoost','SHAP','scikit-learn','Grouped validation'],href:'../paper/analyses_diabetes.pdf'}
];
const certs = [
 ['Microsoft / Certiport · Mar 2026','Azure AI Fundamentals (AI-900)','964 / 1,000 — passed exam','../certifications/AI/AI_Microsoft.pdf'],
 ['INE · Oct 2026','Web Application Penetration Tester','eWPT certification awarded','../certifications/cyber/Cyber_INE.pdf'],
 ['IBM / Cognitive Class · Sep 2026','Big Data 101','Course completion','../certifications/AI/IBM%20BD0101EN%20Certificate%20_%20Cognitive%20Class.pdf'],
 ['HackerRank · Feb 2026','Go (Intermediate)','Skill assessment passed','../certifications/hackrank/golang_intermediate%20certificate-2.pdf'],
 ['HackerRank · Feb 2026','Go (Basic)','Skill assessment passed','../certifications/hackrank/golang_basic%20certificate-2.pdf'],
 ['HackerRank · Sep 2023','Problem Solving (Basic)','Skill assessment passed','../certifications/hackrank/problem_solving_basic%20certificate-2.pdf'],
 ['HackerRank · Feb 2023','SQL (Basic)','Skill assessment passed','../certifications/hackrank/sql_basic%20certificate-1.pdf']
];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const tags = items => '<div class="tags">'+items.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>';
let activeFilter='All';
const filters=['All','Backend','Data Engineering','AI','DevOps'];
function renderProjects(){
 $('#project-filters').innerHTML=filters.map(f=>'<button class="filter" aria-pressed="'+(f===activeFilter)+'" data-filter="'+f+'">'+f+'</button>').join('');
 $('#projects').innerHTML=projects.filter(p=>activeFilter==='All'||p.groups.includes(activeFilter)).map(p=>`
 <article class="project-card"><div class="project-art" data-theme="${p.theme}" aria-label="${esc(p.flow.join(' → '))}">${p.flow.map(x=>'<span class="flow-item">'+esc(x)+'</span>').join('<span class="flow-arrow" aria-hidden="true">→</span>')}</div>
 <div class="project-body"><div class="project-title-row"><span class="project-domain">${p.domain}</span><span class="status">${p.status}</span></div><h3>${p.title}</h3><p>${p.description}</p><div class="proof">${p.proof.map(([n,l])=>'<div><strong>'+esc(n)+'</strong><small>'+esc(l)+'</small></div>').join('')}</div>${tags(p.tags)}<div class="project-links"><a class="report-link" href="report.html?id=${p.id}&amp;from=work">Explore case study →</a><a class="text-link" target="_blank" rel="noopener" href="https://github.com/dynmous91/${p.repo}">Repository ↗</a></div></div></article>`).join('');
}
renderProjects();
$('#project-filters').addEventListener('click',e=>{const btn=e.target.closest('[data-filter]');if(btn){activeFilter=btn.dataset.filter;renderProjects();$('[data-filter="'+activeFilter+'"]').focus();}});
$('#expertise-grid').innerHTML=expertise.map(([icon,title,description])=>`<article class="expertise-card"><div class="expertise-icon" aria-hidden="true">${icon}</div><h3>${title}</h3><p>${description}</p></article>`).join('');
$('#timeline').innerHTML=jobs.map(([date,company,role,description],i)=>`<details class="timeline-item" ${i===0?'open':''}><summary><div><span class="date">${date}</span><strong>${company}</strong><small>${role}</small></div></summary><p>${description}</p></details>`).join('')+'<p class="fineprint">Overlapping project engagements are not added to total career duration.</p>';
$('#research-grid').innerHTML=research.map(r=>`<article class="research-card"><p class="eyebrow">${r.area}</p><h3>${r.title}</h3><p>${r.description}</p><div class="research-number">${r.number}</div><span class="fineprint">${r.label}</span>${tags(r.tags)}<div class="project-links"><a class="text-link" href="${r.href}" target="_blank">Read paper (PDF) ↗</a><a class="report-link" href="report.html?id=${r.id}&amp;from=research">Research summary →</a></div></article>`).join('');
$('#cert-grid').innerHTML=certs.map(([issuer,title,description,href])=>`<article class="cert-card"><p class="issuer">${issuer}</p><h3>${title}</h3><p>${description}</p><a href="${href}" target="_blank">View evidence ↗</a></article>`).join('');
const contacts = [
 { title:'Email', href:'mailto:realary27@gmail.com', detail:'realary27@gmail.com', icon:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>' },
 { title:'WhatsApp', href:'https://wa.me/6282211843505', detail:'0822 1184 3505', icon:'<path d="M20.5 11.8a8.5 8.5 0 0 1-12.4 7.5L3 21l1.7-5A8.5 8.5 0 1 1 20.5 11.8Z"/><path d="M8.1 7.2c-.8 0-1.1.7-1.1 1.5 0 3.2 3.7 6.9 6.9 6.9.8 0 1.5-.4 1.5-1.2l-2.7-1.5-.9 1c-1.8-.8-2.7-1.7-3.5-3.5l1-.9-1.2-2.3Z"/>' },
 { title:'LinkedIn', href:'https://www.linkedin.com/in/saputra-ari-wijaya-3073a9224', detail:'LinkedIn profile', icon:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 10v7M11 17v-7m0 3a2.5 2.5 0 0 1 5 0v4"/><circle cx="7.5" cy="7" r=".8" fill="currentColor" stroke="none"/>' },
 { title:'GitHub', href:'https://github.com/dynmous91', detail:'GitHub profile', icon:'<path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.21.68-.48v-1.86c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.45-1.11-1.45-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03A9.56 9.56 0 0 1 12 6.84c.85 0 1.7.11 2.5.34 1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.73c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" fill="currentColor" stroke="none"/>' }
];
$('#contact-actions').innerHTML=contacts.map(c=>`<a class="contact-icon-link" href="${c.href}" ${c.href.startsWith('mailto:')?'':'target="_blank" rel="noopener"'} title="${esc(c.detail)}" aria-label="${esc(c.title+': '+c.detail)}"><span class="contact-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c.icon}</svg></span><span class="contact-icon-title">${c.title}</span></a>`).join('');
function renderDocuments(){
 const q=$('#doc-search').value.trim().toLowerCase(),category=$('#doc-filter').value;
 const docs=data.documents.filter(d=>(category==='All'||d.category===category)&&[d.title,d.category,d.type,decodeURIComponent(d.href)].join(' ').toLowerCase().includes(q));
 $('#doc-count').textContent=docs.length+' of '+data.documents.length+' documents';
 $('#documents').innerHTML=docs.length?docs.map(d=>`<div class="doc-row"><span class="filetype ${d.type.toLowerCase()}">${d.type}</span><div><strong>${esc(d.title)}</strong><small>${d.category} · ${d.type==='MD'?'Report':'Original document'}</small></div>${d.report?'<a class="text-link" href="report.html?id='+d.report+'&amp;from=library">Read →</a>':'<a class="text-link" href="'+esc(d.href)+'" target="_blank">Open ↗</a>'}</div>`).join(''):'<p class="empty">No matching documents. Try another search or category.</p>';
}
$('#doc-search').addEventListener('input',renderDocuments);
$('#doc-filter').addEventListener('change',renderDocuments);
renderDocuments();
const knowledgeGroups=[
 ['Data Engineering','Airflow, Airbyte, CDC, warehouse, data marts, pipelines and streaming.'],
 ['Backend','API services, Rust, protocols, asynchronous I/O, SQL and transactions.'],
 ['AI & ML','Homelab, LiteLLM, LangChain, RAG, local inference and evaluation.'],
 ['Research & ML','Validation, benchmarking, XGBoost, SHAP and model metrics.'],
 ['DevOps & QA','CI/CD, observability, recovery, Docker, QA and MLOps.'],
 ['Security','Authorization, web security, privacy and secure logging.']
];
$('#knowledge-preview').innerHTML=knowledgeGroups.map(([category,description])=>{const count=window.KNOWLEDGE_TOPICS.filter(t=>t.category===category).length;return '<a class="knowledge-preview-card" href="knowledge.html?category='+encodeURIComponent(category)+'"><span class="project-domain">'+count+' topics</span><h3>'+esc(category)+'</h3><p>'+esc(description)+'</p><span class="text-link">Explore →</span></a>';}).join('');
const menu=$('.menu-toggle'), nav=$('#navigation');
menu.addEventListener('click',()=>{const opened=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(opened));menu.textContent=opened?'×':'☰';});
nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';}});
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){nav.querySelectorAll('a').forEach(a=>a.classList.toggle('active',a.hash==='#'+entry.target.id));}});},{rootMargin:'-15% 0px -65% 0px'});nav.querySelectorAll('a').forEach(a=>{const section=$(a.hash);if(section)observer.observe(section);});}
