/* =============================================================================
   APP UX — conforto, hábitos e confiança (módulo de experiência de uso)
   -----------------------------------------------------------------------------
   O que este arquivo faz:
     - Abas internas (sub-abas) em "Practice & Progress" e "Vocabulary & Writing"
     - Cabeçalho compacto dentro das áreas (o menu principal continua como era)
     - Modo foco (esconde cabeçalho e menus durante exercícios, prova e escrita)
     - Avisos com "Desfazer" (em vez de janelas de confirmação ao apagar)
     - Pequenas comemorações discretas (tema concluído, meta do dia, sequência de dias)
     - Meta diária de estudo e tamanho do texto (em Settings)
     - Tela de boas-vindas na primeira abertura
     - Lembrete de backup (a cada 2 semanas) e aviso de nova versão ("Atualizar agora")
     - Botões maiores no celular
   Pontos de ligação em index.html:
     route()                 AppUX.onRoute(view)
     fim do script principal AppUX.init()
     apagar item             AppUX.undo(mensagem, funcaoQueDesfaz)
     comemorar               AppUX.celebrate(chave, mensagem)
     sessão de exercícios    AppUX.focus('practice', true|false)
     registro do service worker  AppUX.registerSW()
   Dependências (globais do app, em tempo de execução): studyTime, streak, dayStr, vocabulary, writing,
   cards, done, playlist, practiceStats, WeeklySummary.
   ============================================================================= */
const AppUX=(()=>{
'use strict';
const GROUPS=[
 {id:'practice',label:'Practice & Progress',tabs:[['practice','Exercises'],['level','Level Test'],['stats','Statistics']]},
 {id:'words',label:'Vocabulary & Writing',tabs:[['vocabulary','Vocabulary Bank'],['writing','Writing Lab']]}
];
const K={welcome:'englishStudiesWelcomeV1',goal:'englishStudiesDailyGoal',obj:'englishStudiesObjectiveV1',font:'englishStudiesFontScale',
 mile:'englishStudiesMilestonesV1',first:'englishStudiesFirstUseV1',snooze:'englishStudiesBackupSnoozeV1'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(k,fb)=>{try{const v=localStorage.getItem(k);return v==null?fb:JSON.parse(v)}catch(e){return fb}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const $=id=>document.getElementById(id);

const css=`
html[data-view]:not([data-view="home"]) header{padding:10px 14px 4px}
html[data-view]:not([data-view="home"]) .wrap{flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:nowrap;gap:10px}
html[data-view]:not([data-view="home"]) h1{font-size:1rem;line-height:1.2;padding-right:0;order:0}
html[data-view]:not([data-view="home"]) .eyebrow,html[data-view]:not([data-view="home"]) header p{display:none}
html[data-view]:not([data-view="home"]) .chip{position:static;order:2;flex:none}
html[data-view]:not([data-view="home"]) .vsub,html[data-view]:not([data-view="home"]) .rt-kicker,html[data-view]:not([data-view="home"]) .eas-kicker{display:none}
html[data-view]:not([data-view="home"]) .vtitle{font-size:1.15rem;margin-bottom:8px}
html[data-view]:not([data-view="home"]) .back{margin-bottom:10px}
html[data-view]:not([data-view="home"]) main{padding-top:8px}
html[data-view]:not([data-view="home"]) [class*="-hero"]{padding-top:12px;padding-bottom:12px;margin-bottom:12px}
html[data-view]:not([data-view="home"]) [class*="-hero"] h2{font-size:1.2rem;margin:0 0 4px}
.ux-subtabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}
.ux-subtabs a{display:inline-flex;align-items:center;min-height:44px;padding:6px 16px;border:var(--bw2) solid var(--edge);border-radius:999px;background:var(--card);color:var(--ink);font-weight:800;font-size:.92rem;text-decoration:none;box-shadow:var(--sh-s)}
.ux-subtabs a[aria-current="page"]{background:var(--sel-bg);color:var(--sel-fg)}
.ux-subtabs a:hover{text-decoration:none}
html[data-focus] header,html[data-focus] .back,html[data-focus] .ux-subtabs,html[data-focus] .vsub,html[data-focus] .vtitle,html[data-focus] [class*="-hero"]{display:none!important}
html[data-focus] main{padding-top:10px}
#uxToasts{position:fixed;left:0;right:0;bottom:14px;z-index:60;display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 12px;pointer-events:none}
.ux-toast{pointer-events:auto;display:flex;gap:12px;align-items:center;max-width:min(520px,100%);padding:10px 14px;border:var(--bw2) solid var(--edge);border-radius:var(--rad-m);background:var(--card);color:var(--ink);box-shadow:var(--sh);font-weight:700;font-size:.92rem}
.ux-toast .btn{min-height:40px;padding:6px 12px;white-space:nowrap}
.ux-toast.cele{background:var(--accent2)}
.ux-banner{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 14px;padding:12px 14px;border:var(--bw2) solid var(--edge);border-radius:var(--rad-m);background:var(--accent2);color:var(--ink)}
.ux-banner p{margin:0;flex:1 1 220px;font-size:.92rem}
.ux-banner .row{display:flex;gap:8px;flex-wrap:wrap}
.ux-goal{margin:4px 0 0;font-size:.82rem;color:var(--muted);font-weight:700}
.ux-weeklink{display:inline-flex;align-items:center;min-height:44px;margin-top:4px;font-size:.88rem}
.ux-empty{padding:14px;border:var(--bw2) dashed var(--edge);border-radius:var(--rad-m);background:var(--card);text-align:left}
.ux-empty strong{display:block;margin-bottom:4px}
.ux-empty p{margin:0 0 10px;font-size:.92rem;color:var(--muted)}
dialog#uxWelcome{border:var(--bw) solid var(--edge);border-radius:var(--rad);background:var(--card);color:var(--ink);box-shadow:var(--sh);max-width:min(460px,92vw);width:100%;padding:20px}
dialog#uxWelcome::backdrop{background:rgba(10,12,40,.6)}
dialog#uxWelcome h2{margin:0 0 6px;font-size:1.15rem}
dialog#uxWelcome .step{font-size:.8rem;color:var(--muted);font-weight:800;margin:0 0 8px}
.ux-choices{display:grid;gap:8px;margin:12px 0}
.ux-choices button{min-height:48px;text-align:left;padding:8px 14px;border:var(--bw2) solid var(--edge);border-radius:var(--rad-m);background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}
.ux-choices button[aria-pressed="true"]{background:var(--sel-bg);color:var(--sel-fg)}
.ux-choices.two{grid-template-columns:1fr 1fr}
.ux-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px}
@media(pointer:coarse),(max-width:760px){
 .btn,.qoption,.plfilter button,.practice-tab,select,.menucard{min-height:44px}
 .back{display:inline-flex;align-items:center;min-height:44px}
 summary{padding-block:10px;min-height:44px}
 .del,button.del{min-width:44px;min-height:44px}
 input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea{min-height:44px}
 .check{min-height:44px}
}
.ux-fontseg{display:flex;gap:6px;flex-wrap:wrap}
`;
{const st=document.createElement('style');st.id='app-ux-css';st.textContent=css;document.head.appendChild(st)}

let toastTimer=null;
function host(){let h=$('uxToasts');if(!h){h=document.createElement('div');h.id='uxToasts';h.setAttribute('role','status');h.setAttribute('aria-live','polite');document.body.appendChild(h)}return h}
function toast(msg,opts){
 opts=opts||{}; const h=host(); h.innerHTML='';
 const t=document.createElement('div'); t.className='ux-toast'+(opts.cele?' cele':'');
 t.innerHTML=`<span>${esc(msg)}</span>`;
 if(opts.action){const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=opts.label||'Desfazer';b.addEventListener('click',()=>{h.innerHTML='';try{opts.action()}catch(e){}});t.appendChild(b)}
 h.appendChild(t); clearTimeout(toastTimer);
 if(opts.ms!==0)toastTimer=setTimeout(()=>{if(t.parentNode)t.remove()},opts.ms||(opts.action?7000:4500));
}
const undo=(msg,fn)=>toast(msg,{action:fn,label:'Desfazer',ms:7000});
function celebrate(key,msg){
 const m=get(K.mile,{}); if(m[key])return false;
 m[key]=1; put(K.mile,m); toast('🎉 '+msg,{cele:true,ms:6000}); return true;
}

function buildSubtabs(){
 for(const g of GROUPS){
  for(const [view] of g.tabs){
   const sec=$('view-'+view); if(!sec||sec.querySelector('.ux-subtabs'))continue;
   const nav=document.createElement('nav'); nav.className='ux-subtabs'; nav.setAttribute('aria-label',g.label); nav.dataset.group=g.id;
   nav.innerHTML=g.tabs.map(([v,l])=>`<a href="#${v}" data-tab="${v}">${esc(l)}</a>`).join('');
   const back=sec.querySelector('.back'); if(back)back.insertAdjacentElement('afterend',nav); else sec.insertAdjacentElement('afterbegin',nav);
  }
 }
}
function markTabs(view){document.querySelectorAll('.ux-subtabs a').forEach(a=>{if(a.dataset.tab===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}

const focusSrc={practice:false,level:false,writing:false}, focusView={practice:'practice',level:'level',writing:'writing'};
function focus(src,on){focusSrc[src]=!!on;applyFocus()}
function applyFocus(){
 const cur=document.documentElement.dataset.view;
 const active=Object.keys(focusSrc).some(k=>focusSrc[k]&&focusView[k]===cur);
 if(active)document.documentElement.setAttribute('data-focus','1'); else document.documentElement.removeAttribute('data-focus');
}
function bindWritingFocus(){
 const v=$('view-writing'); if(!v||v.dataset.fbound)return; v.dataset.fbound='1';
 v.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('textarea'))focus('writing',true)});
 v.addEventListener('focusout',e=>{if(e.target.matches&&e.target.matches('textarea'))setTimeout(()=>{if(!v.contains(document.activeElement)||!document.activeElement.matches('textarea'))focus('writing',false)},150)});
}

const FONTS=[['A−',90],['A',100],['A+',112],['A++',125]];
function applyFont(){const p=get(K.font,100);document.documentElement.style.fontSize=p+'%'}
const goalMin=()=>{const g=get(K.goal,10);return [0,10,15,20,30].includes(g)?g:10};
function todaySec(){try{return studyTime.days[dayStr(new Date())]||0}catch(e){return 0}}
function checkGoal(){
 const g=goalMin(); if(!g)return;
 if(todaySec()>=g*60)celebrate('goal-'+dayStr(new Date()),`Meta do dia atingida: ${g} minutos de estudo!`);
}
function renderGoalLine(){
 const info=document.querySelector('#view-home .stinfo'); if(!info)return;
 let el=$('uxGoal'); if(!el){el=document.createElement('p');el.id='uxGoal';el.className='ux-goal';info.appendChild(el)}
 const g=goalMin();
 if(!g){el.textContent='Meta diária desligada (ajuste em Settings).'}
 else{const m=Math.floor(todaySec()/60);el.textContent=m>=g?`Meta de hoje: ${g} min — cumprida ✓`:`Meta de hoje: ${m}/${g} min`}
 const box=$('studyTimeBox'); if(box&&!$('uxWeekLink')){const a=document.createElement('a');a.id='uxWeekLink';a.className='ux-weeklink';a.href='#stats';a.textContent='Ver resumo da semana →';box.appendChild(a)}
}

function buildSettingsBox(){
 const grid=document.querySelector('#view-settings .setgrid'); if(!grid||$('uxSettings'))return;
 const sec=document.createElement('section'); sec.className='box'; sec.id='uxSettings'; sec.setAttribute('aria-label','Conforto e hábitos');
 sec.innerHTML=`<h3>🧭 Conforto e hábitos</h3>
 <h4 class="seth">Tamanho do texto</h4>
 <div class="plfilter big ux-fontseg" id="uxFontSeg" role="group" aria-label="Tamanho do texto">${FONTS.map(([l,p])=>`<button type="button" data-font="${p}" aria-pressed="false">${l}</button>`).join('')}</div>
 <h4 class="seth">Meta diária de estudo</h4>
 <select id="uxGoalSel" aria-label="Meta diária"><option value="0">Desligada</option><option value="10">10 minutos</option><option value="15">15 minutos</option><option value="20">20 minutos</option><option value="30">30 minutos</option></select>
 <p class="note">A meta usa o tempo em que o app fica aberto e em uso. Ao cumprir, você recebe um aviso discreto.</p>
 <h4 class="seth">Introdução</h4>
 <button class="btn ghost" type="button" id="uxReWelcome">Rever a introdução</button>`;
 grid.appendChild(sec);
 const sync=()=>{const p=get(K.font,100);sec.querySelectorAll('[data-font]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.font)===p)));$('uxGoalSel').value=String(goalMin())};
 sec.addEventListener('click',e=>{
  const b=e.target.closest('[data-font]'); if(b){put(K.font,Number(b.dataset.font));applyFont();sync();return}
  if(e.target.id==='uxReWelcome')welcome(true);
 });
 $('uxGoalSel').addEventListener('change',e=>{put(K.goal,Number(e.target.value));sync();renderGoalLine()});
 sync();
}

function daysSince(iso){const t=new Date(iso).getTime();return isNaN(t)?null:Math.floor((Date.now()-t)/864e5)}
function backupDue(){
 const snooze=get(K.snooze,0); if(snooze&&Date.now()<snooze)return null;
 let last=null; try{last=localStorage.getItem('englishStudiesLastBackup');last=last?JSON.parse(last):null}catch(e){}
 const d=last?daysSince(last):null;
 if(d!==null&&d>=14)return {days:d,never:false};
 if(d===null){const f=daysSince(get(K.first,new Date().toISOString())); if(f!==null&&f>=3)return {days:f,never:true}}
 return null;
}
function renderBanners(){
 const home=$('view-home'); if(!home)return;
 let box=$('uxBanners'); if(!box){box=document.createElement('div');box.id='uxBanners';home.insertAdjacentElement('afterbegin',box)}
 const due=backupDue();
 if(!due){box.innerHTML='';return}
 box.innerHTML=`<div class="ux-banner" role="region" aria-label="Lembrete de backup"><p><b>Hora de fazer um backup.</b> ${due.never?'Você ainda não exportou seus dados.':`Faz ${due.days} dias desde o último backup.`} Seus dados ficam só neste aparelho.</p><div class="row"><button class="btn" type="button" data-ux="backup">Exportar agora</button><button class="btn ghost" type="button" data-ux="snooze">Lembrar depois</button></div></div>`;
}
document.addEventListener('click',e=>{
 const go=e.target.closest&&e.target.closest('[data-ux-go]');
 if(go){const t=go.dataset.uxGo==='vocab'?$('vocabWord'):($('writingTitle')||document.querySelector('#view-writing textarea'));if(t){t.scrollIntoView({block:'center'});t.focus()}return}
 const b=e.target.closest&&e.target.closest('[data-ux]'); if(!b)return;
 if(b.dataset.ux==='backup'){const x=$('exportBtn');if(x){x.click();setTimeout(renderBanners,400)}}
 else if(b.dataset.ux==='snooze'){put(K.snooze,Date.now()+3*864e5);renderBanners()}
});

const OBJ=[['work','💼 Trabalho','Entender textos e reuniões em inglês'],['travel','✈️ Viagem','Me virar bem em outros países'],['exam','🎓 Prova','Chegar a um certo nível (CEFR)'],['daily','💬 Dia a dia','Conversar, ouvir e ler com mais naturalidade']];
const FIRST={work:['#topics','Abrir Relevant Topics'],travel:['#practice','Treinar Listening'],exam:['#level','Fazer a prova de nível'],daily:['#practice','Começar uma sessão de exercícios']};
function isNewcomer(){
 try{return practiceStats.answered===0&&cards.length===0&&vocabulary.length===0&&done.size===0&&playlist.music.length===0&&playlist.watch.length===0&&(!writing||!writing.versions||writing.versions.length===0)}catch(e){return true}
}
function welcome(force){
 if(!force&&(get(K.welcome,false)||!isNewcomer()))return;
 let dlg=$('uxWelcome'); if(!dlg){dlg=document.createElement('dialog');dlg.id='uxWelcome';dlg.setAttribute('aria-label','Boas-vindas');document.body.appendChild(dlg)}
 let step=1, obj=get(K.obj,'daily');
 const styles=[['adesivo','Adesivo'],['caderno','Caderno anotado'],['estudio','Estúdio'],['metro','Linha de metrô'],['calma','Calma'],['foco','Foco']];
 const close=()=>{put(K.welcome,true);if(dlg.open)dlg.close()};
 const draw=()=>{
  if(step===1)dlg.innerHTML=`<p class="step">Passo 1 de 3</p><h2>Bem-vindo(a)! Qual é o seu objetivo?</h2><p class="note">Isso só ajuda a sugerir o primeiro passo. Dá para mudar tudo depois.</p><div class="ux-choices">${OBJ.map(([k,t,d])=>`<button type="button" data-o="${k}" aria-pressed="${k===obj}"><span>${t}</span><br><small>${d}</small></button>`).join('')}</div><div class="ux-actions"><button class="btn ghost" type="button" data-w="skip">Pular</button><button class="btn" type="button" data-w="next">Continuar</button></div>`;
  else if(step===2){const cur=document.documentElement.dataset.style||'adesivo';dlg.innerHTML=`<p class="step">Passo 2 de 3</p><h2>Escolha o visual</h2><p class="note">O visual muda na hora. Você pode trocar quando quiser em Settings.</p><div class="ux-choices two">${styles.map(([k,l])=>`<button type="button" data-s="${k}" aria-pressed="${k===cur}">${l}</button>`).join('')}</div><div class="ux-actions"><button class="btn ghost" type="button" data-w="back">Voltar</button><button class="btn" type="button" data-w="next">Continuar</button></div>`}
  else{const f=FIRST[obj]||FIRST.daily;dlg.innerHTML=`<p class="step">Passo 3 de 3</p><h2>Seu primeiro passo</h2><p class="note">Sugestão para quem estuda para <b>${esc((OBJ.find(o=>o[0]===obj)||OBJ[3])[1].replace(/^\S+\s/,''))}</b>:</p><div class="ux-actions" style="justify-content:flex-start"><button class="btn" type="button" data-w="go">${esc(f[1])}</button><button class="btn ghost" type="button" data-w="menu">Ver o menu</button></div>`}
 };
 dlg.onclick=e=>{
  const o=e.target.closest('[data-o]'); if(o){obj=o.dataset.o;put(K.obj,obj);draw();return}
  const s=e.target.closest('[data-s]'); if(s){const b=document.querySelector(`#styleSeg [data-style="${s.dataset.s}"]`);if(b)b.click();draw();return}
  const w=e.target.closest('[data-w]'); if(!w)return;
  const a=w.dataset.w;
  if(a==='next'){step++;draw()}else if(a==='back'){step--;draw()}
  else if(a==='skip'||a==='menu'){close()}
  else if(a==='go'){const f=FIRST[obj]||FIRST.daily;close();location.hash=f[0];
   if(f[0]==='#practice'&&obj==='travel')setTimeout(()=>{try{showPracticeTab('exercises');document.getElementById('practiceTopic').value='Listening Comprehension';document.getElementById('practiceTopic').dispatchEvent(new Event('change',{bubbles:true}))}catch(_){}},120)}
 };
 dlg.oncancel=()=>{put(K.welcome,true)};
 draw(); if(!dlg.open)(dlg.showModal?dlg.showModal():dlg.setAttribute('open',''));
}

let updating=false;
function showUpdate(worker){
 toast('Nova versão disponível.',{label:'Atualizar agora',ms:0,action:()=>{updating=true;try{worker.postMessage({type:'SKIP_WAITING'})}catch(e){location.reload()}}});
}
function registerSW(){
 if(!('serviceWorker' in navigator))return;
 window.addEventListener('load',()=>{
  navigator.serviceWorker.register('service-worker.js').then(reg=>{
   if(reg.waiting&&navigator.serviceWorker.controller)showUpdate(reg.waiting);
   reg.addEventListener('updatefound',()=>{
    const nw=reg.installing; if(!nw)return;
    nw.addEventListener('statechange',()=>{if(nw.state==='installed'&&navigator.serviceWorker.controller)showUpdate(nw)});
   });
   setInterval(()=>{try{reg.update()}catch(e){}},30*60*1000);
  }).catch(()=>{});
 });
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updating)location.reload()});
}

function onRoute(view){
 document.documentElement.dataset.view=view;
 markTabs(view); applyFocus();
 if(view==='home'){renderBanners();renderGoalLine()}
 if(view==='stats'&&typeof WeeklySummary!=='undefined')WeeklySummary.render();
 if(view==='writing')bindWritingFocus();
}
function afterVisit(){
 try{const n=streak.current;[7,14,30,60,100].forEach(m=>{if(n>=m)celebrate('streak-'+m,`${m} dias seguidos de estudo! Continue assim.`)})}catch(e){}
}
function init(){
 if(!get(K.first,null))put(K.first,new Date().toISOString());
 applyFont(); buildSubtabs(); buildSettingsBox(); bindWritingFocus();
 if(typeof VoicePrefs!=='undefined')VoicePrefs.init();
 if(typeof WordCapture!=='undefined')WordCapture.init();
 onRoute(document.documentElement.dataset.view||'home');
 afterVisit(); checkGoal();
 setInterval(()=>{checkGoal();if(!$('view-home').hidden)renderGoalLine()},5000);
 setTimeout(()=>{if(!document.documentElement.hasAttribute('data-share'))welcome(false)},600);
}
return {toast,undo,celebrate,focus,onRoute,init,registerSW,renderBanners,welcome,buildSubtabs};
})();
