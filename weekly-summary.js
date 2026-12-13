/* =============================================================================
   WEEKLY SUMMARY — resumo da semana (aparece em Learning Statistics)
   -----------------------------------------------------------------------------
   Regras simples, sem IA. Compara os últimos 7 dias com os 7 dias anteriores.
   Guarda um pequeno registro diário (questões, acertos por tópico, flashcards, temas concluídos).
   O resto vem de dados que o app já tem: tempo de estudo (studyTime), palavras (vocabulary.createdAt),
   textos (writing.versions[].savedAt) e provas (LevelTest).

   Pontos de ligação em index.html:
     recordPractice() / overridePractice()   WeeklySummary.log('q'|'qfix', {topic, ok})
     flashcards (revisão)                    WeeklySummary.log('fc')
     saveResourceState() (tema concluído)    WeeklySummary.log('topic')
     route() ao abrir #stats                 AppUX.onRoute -> WeeklySummary.render()
     backup                                  exportState() / clean(raw) / setState(state)
   Armazenamento: localStorage 'englishStudiesActivityV1'.
   ============================================================================= */
const WeeklySummary=(()=>{
'use strict';
const KEY='englishStudiesActivityV1', DAYRE=/^\d{4}-\d{2}-\d{2}$/;
const css=`
.ws-card{border:var(--bw) solid var(--edge);border-radius:var(--rad);box-shadow:var(--sh);background:var(--card);padding:16px;margin:0 0 16px}
.ws-card h3{margin:0 0 4px;font-size:1.05rem}
.ws-lead{margin:6px 0 12px;line-height:1.5}
.ws-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:12px 0}
.ws-item{border:var(--bw2) solid var(--edge);border-radius:var(--rad-m);padding:10px 12px;background:var(--bg)}
.ws-item strong{display:block;font-size:1.2rem;font-family:var(--ff-head);font-weight:var(--fw-head2)}
.ws-item span{display:block;font-size:.8rem;color:var(--muted);font-weight:700}
.ws-item small{display:block;font-size:.78rem;color:var(--muted);margin-top:2px}
.ws-up{color:var(--ok)}.ws-down{color:var(--danger)}
.ws-focus{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;margin-top:6px}
`;
{const st=document.createElement('style');st.id='weekly-summary-css';st.textContent=css;document.head.appendChild(st)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null;
const readRaw=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(S()))}catch(e){}};
const S=()=>state||(state=clean(readRaw()));
const num=v=>Math.max(0,Math.floor(Number(v))||0);
function clean(raw){
 const out={days:{}};
 const src=raw&&typeof raw==='object'&&raw.days&&typeof raw.days==='object'?raw.days:{};
 for(const k of Object.keys(src).filter(k=>DAYRE.test(k)).sort().slice(-120)){
  const d=src[k]; if(!d||typeof d!=='object')continue;
  const t={}; if(d.t&&typeof d.t==='object')for(const [name,v] of Object.entries(d.t).slice(0,30)){if(Array.isArray(v))t[String(name).slice(0,60)]=[num(v[0]),num(v[1])]}
  out.days[k]={q:num(d.q),c:num(d.c),f:num(d.f),k:num(d.k),t};
 }
 return out;
}
const today=()=>dayStr(new Date());
function dayRec(){const d=S().days,k=today();return d[k]||(d[k]={q:0,c:0,f:0,k:0,t:{}})}
function log(kind,data){
 const d=dayRec();
 if(kind==='q'||kind==='qfix'){
  const topic=String((data&&data.topic)||'Outros').slice(0,60), ok=!!(data&&data.ok);
  const t=d.t[topic]||(d.t[topic]=[0,0]);
  if(kind==='q'){d.q++;t[0]++;if(ok){d.c++;t[1]++}}
  else{d.c++;t[1]++}                       // resposta corrigida para certa
 }else if(kind==='fc')d.f++;
 else if(kind==='topic')d.k++;
 const keys=Object.keys(S().days).sort(); if(keys.length>120)keys.slice(0,keys.length-120).forEach(k=>delete S().days[k]);
 persist();
}
function range(offset){
 const now=new Date(), out=[];
 for(let i=6;i>=0;i--)out.push(dayStr(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i-offset*7)));
 return out;
}
const inRange=(ts,dates)=>dates.includes(dayStr(new Date(Number(ts)||0)));
function collect(dates){
 const act=S().days, r={sec:0,days:new Set(),q:0,c:0,f:0,k:0,topics:{},words:0,texts:0,tests:0};
 for(const d of dates){
  const sec=(typeof studyTime!=='undefined'&&studyTime.days[d])||0; r.sec+=sec; if(sec>0)r.days.add(d);
  const a=act[d]; if(a){r.q+=a.q;r.c+=a.c;r.f+=a.f;r.k+=a.k;if(a.q||a.f||a.k)r.days.add(d);
   for(const [t,v] of Object.entries(a.t)){const x=r.topics[t]||(r.topics[t]=[0,0]);x[0]+=v[0];x[1]+=v[1]}}
 }
 if(typeof vocabulary!=='undefined')vocabulary.forEach(v=>{if(inRange(v.createdAt,dates)){r.words++;r.days.add(dayStr(new Date(v.createdAt)))}});
 if(typeof writing!=='undefined'&&writing&&Array.isArray(writing.versions))writing.versions.forEach(v=>{if(inRange(v.savedAt,dates)){r.texts++;r.days.add(dayStr(new Date(v.savedAt)))}});
 try{LevelTest.exportState().attempts.forEach(a=>{if(inRange(a.at,dates)){r.tests++;r.days.add(dayStr(new Date(a.at)))}})}catch(e){}
 r.activeDays=r.days.size;
 return r;
}
const fmt=sec=>typeof fmtDuration==='function'?fmtDuration(sec):Math.round(sec/60)+' min';
function delta(cur,prev,fmtFn){
 if(!prev&&!cur)return '';
 const d=cur-prev; if(d===0)return '<small>igual à semana anterior</small>';
 const txt=(fmtFn?fmtFn(Math.abs(d)):String(Math.abs(d)));
 return `<small class="${d>0?'ws-up':'ws-down'}">${d>0?'▲ +':'▼ −'}${txt} vs. semana anterior</small>`;
}
function ensureContainer(){
 let c=document.getElementById('weeklySummary'); if(c)return c;
 const view=document.getElementById('view-stats'); if(!view)return null;
 c=document.createElement('section'); c.id='weeklySummary'; c.className='ws-card'; c.setAttribute('aria-label','Resumo da semana');
 const anchor=view.querySelector('#statsGrid,.stats-grid-v2');
 if(anchor)view.insertBefore(c,anchor); else view.appendChild(c);
 return c;
}
function build(){
 const cur=collect(range(0)), prev=collect(range(1));
 const acc=cur.q?Math.round(cur.c/cur.q*100):0;
 const any=cur.sec>0||cur.q>0||cur.words>0||cur.texts>0||cur.f>0||cur.tests>0||cur.k>0;
 if(!any){
  return `<h3>🗓️ Resumo da semana</h3><p class="ws-lead">Ainda não há atividade nos últimos 7 dias. Que tal começar com uma sessão curta de exercícios?</p><div style="display:flex;gap:9px;flex-wrap:wrap"><a class="btn" href="#practice">Começar uma sessão</a></div>`;
 }
 const parts=[];
 parts.push(`Nos últimos 7 dias você estudou <b>${fmt(cur.sec)}</b> em <b>${cur.activeDays}</b> ${cur.activeDays===1?'dia':'dias'}`+(prev.sec>0&&cur.sec!==prev.sec?`, ${cur.sec>prev.sec?'<b class="ws-up">mais</b>':'<b class="ws-down">menos</b>'} que na semana anterior (${fmt(prev.sec)}).`:'.'));
 if(cur.q)parts.push(`Respondeu <b>${cur.q}</b> ${cur.q===1?'questão':'questões'} com <b>${acc}%</b> de acertos.`);
 const extra=[]; if(cur.words)extra.push(`${cur.words} ${cur.words===1?'palavra nova':'palavras novas'}`); if(cur.texts)extra.push(`${cur.texts} ${cur.texts===1?'texto salvo':'textos salvos'}`); if(cur.tests)extra.push(`${cur.tests} ${cur.tests===1?'prova de nível':'provas de nível'}`);
 if(extra.length)parts.push('Também salvou: '+extra.join(', ')+'.');
 const tops=Object.entries(cur.topics).filter(([,v])=>v[0]>=4).map(([t,v])=>({t,n:v[0],a:v[1]/v[0]}));
 tops.sort((a,b)=>b.a-a.a);
 const best=tops[0]&&tops[0].a>=0.7?tops[0]:null, worst=tops.length?tops[tops.length-1]:null;
 if(best)parts.push(`Ponto forte da semana: <b>${esc(best.t)}</b> (${Math.round(best.a*100)}%).`);
 let focus='';
 if(worst&&worst.a<0.75&&worst!==best){
  parts.push(`Vale rever: <b>${esc(worst.t)}</b> (${Math.round(worst.a*100)}%).`);
  focus=`<div class="ws-focus"><span class="note">Próximo foco sugerido</span><button class="btn" type="button" data-ws-practice="${esc(worst.t)}">Practise ${esc(worst.t)}</button></div>`;
 }
 const grid=[
  ['Tempo de estudo',fmt(cur.sec),delta(cur.sec,prev.sec,fmt)],
  ['Dias ativos',`${cur.activeDays}/7`,delta(cur.activeDays,prev.activeDays)],
  ['Questões',String(cur.q),cur.q?`<small>${acc}% de acertos</small>`:delta(cur.q,prev.q)],
  ['Palavras novas',String(cur.words),delta(cur.words,prev.words)],
  ['Textos salvos',String(cur.texts),delta(cur.texts,prev.texts)],
  ['Flashcards revisados',String(cur.f),delta(cur.f,prev.f)]
 ].map(([l,v,d])=>`<div class="ws-item"><span>${l}</span><strong>${v}</strong>${d}</div>`).join('');
 return `<h3>🗓️ Resumo da semana</h3><p class="ws-lead">${parts.join(' ')}</p><div class="ws-grid">${grid}</div>${focus}`;
}
function render(){
 const c=ensureContainer(); if(!c)return;
 c.innerHTML=build();
 if(!c.dataset.bound){
  c.dataset.bound='1';
  c.addEventListener('click',e=>{
   const b=e.target.closest('[data-ws-practice]'); if(!b)return;
   const t=b.dataset.wsPractice; location.hash='#practice';
   setTimeout(()=>{if(typeof showPracticeTab==='function')showPracticeTab('exercises');if(typeof focusPractice==='function')focusPractice(t)},80);
  });
 }
}
return {log,render,build,collect,range,exportState:()=>S(),clean,setState:s=>{state=clean(s);persist()}};
})();
