/* =============================================================================
   VOICE PREFS — escolha de sotaque, voz e velocidade para o Listening
   -----------------------------------------------------------------------------
   Usa as vozes do próprio aparelho (speechSynthesis). Nada é baixado.
   Preferências (localStorage 'englishStudiesVoicePrefsV1'):
     accent  'auto' | 'GB' | 'US'      (auto: prefere britânico, depois americano)
     voice   nome de uma voz específica (opcional, precisa combinar com o sotaque)
     speed   'slow' (x0,8) | 'normal' (x1) | 'fast' (x1,2)  — multiplica a velocidade base do exercício
   Se o aparelho não tiver o sotaque pedido, usa o outro e avisa em Settings.

   Pontos de ligação:
     practice-media.js  speak() -> VoicePrefs.speak(texto, {rate, slow})
     level-test.js      speak() -> VoicePrefs.speak(texto, {rate})
     app-ux.js          AppUX.init() -> VoicePrefs.init()   (cria a caixa "Voz do Listening" em Settings)
   ============================================================================= */
const VoicePrefs=(()=>{
'use strict';
const KEY='englishStudiesVoicePrefsV1';
const SPEED={slow:0.8,normal:1,fast:1.2}, SPEED_LABEL={slow:'Lenta',normal:'Normal',fast:'Rápida'};
const ACCENTS=[['auto','Automático'],['GB','Britânico'],['US','Americano']];
const SAMPLE='Hello! This is how the listening exercises will sound.';
const css=`
.vp-seg{display:flex;gap:6px;flex-wrap:wrap}
.vp-row{margin:6px 0 10px}
#vpStatus{margin:8px 0 0;font-size:.88rem}
`;
{const st=document.createElement('style');st.id='voice-prefs-css';st.textContent=css;document.head.appendChild(st)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const synthOk=()=>typeof window!=='undefined'&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
function clean(p){
 p=p&&typeof p==='object'?p:{};
 return {accent:['auto','GB','US'].includes(p.accent)?p.accent:'auto',voice:String(p.voice||'').slice(0,120),speed:SPEED[p.speed]?p.speed:'normal'};
}
function load(){try{return clean(JSON.parse(localStorage.getItem(KEY)))}catch(e){return clean(null)}}
let prefs=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch(e){}}
const english=()=>synthOk()?(speechSynthesis.getVoices()||[]).filter(v=>/^en/i.test(v.lang)):[];
const isGB=v=>/^en[-_]GB/i.test(v.lang), isUS=v=>/^en[-_]US/i.test(v.lang);
const score=v=>(v.localService?1:0)+(/natural|premium|enhanced|neural/i.test(v.name)?2:0)-(/compact/i.test(v.name)?1:0);
const byScore=(a,b)=>score(b)-score(a);
function forAccent(acc){const all=english();return acc==='GB'?all.filter(isGB):acc==='US'?all.filter(isUS):all}
function pick(){
 const all=english(); if(!all.length)return {voice:null,fallback:false,none:true};
 if(prefs.voice){
  const v=all.find(x=>x.name===prefs.voice);
  if(v&&(prefs.accent==='auto'||(prefs.accent==='GB'?isGB(v):isUS(v))))return {voice:v,fallback:false};
 }
 if(prefs.accent==='auto'){
  const best=all.filter(isGB).sort(byScore)[0]||all.filter(isUS).sort(byScore)[0]||all.slice().sort(byScore)[0];
  return {voice:best,fallback:false};
 }
 const list=forAccent(prefs.accent).sort(byScore);
 if(list.length)return {voice:list[0],fallback:false};
 const alt=(prefs.accent==='GB'?all.filter(isUS):all.filter(isGB)).sort(byScore)[0]||all[0];
 return {voice:alt,fallback:true};
}
function rate(base,slow){
 let r=(base||0.95)*SPEED[prefs.speed];
 if(slow)r=Math.min(r,0.7);
 return Math.max(0.5,Math.min(1.5,r));
}
function speak(text,opts){
 opts=opts||{};
 if(!synthOk())return {hasVoice:false};
 const p=pick();
 try{speechSynthesis.cancel()}catch(e){}
 const u=new SpeechSynthesisUtterance(text);
 if(p.voice)u.voice=p.voice;
 u.lang=(p.voice&&p.voice.lang)||(prefs.accent==='US'?'en-US':'en-GB');
 u.rate=rate(opts.rate,opts.slow);
 speechSynthesis.speak(u);
 return {hasVoice:!!p.voice,voice:p.voice,fallback:p.fallback,rate:u.rate};
}
function stop(){try{if(synthOk())speechSynthesis.cancel()}catch(e){}}
function describe(){
 const p=pick();
 if(p.none)return 'Este aparelho não tem voz em inglês.';
 const name=`${p.voice.name} (${p.voice.lang.replace('_','-')})`;
 const alt=p.fallback?` Este aparelho não tem voz ${prefs.accent==='GB'?'britânica':'americana'}; usando ${isUS(p.voice)?'a americana':isGB(p.voice)?'a britânica':'outra voz em inglês'}.`:'';
 return `Voz em uso: ${name}. Velocidade: ${SPEED_LABEL[prefs.speed].toLowerCase()}.${alt}`;
}
/* ---------- tela de Settings ---------- */
function refresh(){
 const box=document.getElementById('vpBox'); if(!box)return;
 box.querySelectorAll('[data-accent]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accent===prefs.accent)));
 box.querySelectorAll('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.speed===prefs.speed)));
 const sel=document.getElementById('vpVoice'); if(!sel)return;
 const list=forAccent(prefs.accent).slice().sort(byScore);
 sel.innerHTML='<option value="">Automática</option>'+list.map(v=>`<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang.replace('_','-'))})</option>`).join('');
 sel.value=list.some(v=>v.name===prefs.voice)?prefs.voice:'';
 if(prefs.voice&&sel.value!==prefs.voice){prefs.voice='';save()}
 document.getElementById('vpStatus').textContent=synthOk()?describe():'Este navegador não oferece vozes (o Listening mostra a transcrição).';
}
function init(){
 const grid=document.querySelector('#view-settings .setgrid'); if(!grid||document.getElementById('vpBox'))return;
 const sec=document.createElement('section'); sec.className='box'; sec.id='vpBox'; sec.setAttribute('aria-label','Voz do Listening');
 sec.innerHTML=`<h3>🔊 Voz do Listening</h3>
 <h4 class="seth">Sotaque</h4>
 <div class="plfilter big vp-seg" role="group" aria-label="Sotaque">${ACCENTS.map(([k,l])=>`<button type="button" data-accent="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
 <h4 class="seth">Voz</h4>
 <select id="vpVoice" aria-label="Voz"></select>
 <h4 class="seth">Velocidade</h4>
 <div class="plfilter big vp-seg" role="group" aria-label="Velocidade">${Object.keys(SPEED).map(k=>`<button type="button" data-speed="${k}" aria-pressed="false">${SPEED_LABEL[k]}</button>`).join('')}</div>
 <p class="note">Os exercícios mais difíceis já falam um pouco mais rápido; esta escolha multiplica a velocidade de cada áudio. As vozes vêm do seu aparelho.</p>
 <div class="vp-row"><button class="btn" type="button" id="vpTest">▶ Testar voz</button></div>
 <p id="vpStatus" class="note" aria-live="polite"></p>`;
 grid.appendChild(sec);
 sec.addEventListener('click',e=>{
  const a=e.target.closest('[data-accent]'); if(a){prefs.accent=a.dataset.accent;prefs.voice='';save();refresh();return}
  const s=e.target.closest('[data-speed]'); if(s){prefs.speed=s.dataset.speed;save();refresh();return}
  if(e.target.id==='vpTest'){speak(SAMPLE,{rate:0.95});refresh()}
 });
 sec.querySelector('#vpVoice').addEventListener('change',e=>{prefs.voice=e.target.value;save();refresh()});
 try{speechSynthesis.addEventListener('voiceschanged',refresh)}catch(e){}
 refresh(); setTimeout(refresh,1200);
}
return {init,pick,speak,stop,rate,describe,refresh,voices:english,get:()=>Object.assign({},prefs),set:o=>{prefs=clean(Object.assign({},prefs,o));save();refresh()}};
})();
