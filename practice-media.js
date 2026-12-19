/* =============================================================================
   PRACTICE MEDIA — Reading e Listening dentro do Practice Exercises
   -----------------------------------------------------------------------------
   Perguntas de Reading e Listening têm "group" (id em practiceGroups, em questions.js).
   Este módulo cuida de: mostrar o texto (Reading), tocar o áudio (Listening, voz do aparelho),
   mostrar a transcrição e montar a sessão mantendo cada grupo junto.

   Pontos de ligação em index.html (Practice Exercises):
     practicePool()       filtra perguntas de grupo no modo Written (só múltipla escolha)
     startPractice()      PracticeMedia.assemble(pool, amount, smart)
     renderQuestion()     PracticeMedia.block(q)  (texto ou player acima da pergunta)
     practiceFeedback()   PracticeMedia.answered(q) (libera a transcrição)
     updatePracticeAvailable()  PracticeMedia.note(settings)
   Dependências do app (em tempo de execução): practiceGroups, practiceTopicNames, smartScore,
   targetLevel, shuffle.
   ============================================================================= */
const PracticeMedia=(()=>{
'use strict';
const css=`
.pm-passage{margin:0 0 14px;padding:12px 14px;border-left:4px solid var(--accent);border-radius:0 12px 12px 0;background:var(--accent2);line-height:1.6;font-size:.97rem}
.pm-player{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 12px}
.pm-player .btn{min-height:44px}
.pm-note{margin:0 0 12px;font-size:.88rem;color:var(--muted)}
.pm-transcript{margin:0 0 14px}
.pm-transcript .pm-passage{margin-bottom:0}
.pm-transcript summary{font-weight:800;cursor:pointer;margin-bottom:6px}
`;
{const st=document.createElement('style');st.id='practice-media-css';st.textContent=css;document.head.appendChild(st)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groupOf=q=>q&&q.group&&typeof practiceGroups!=='undefined'?practiceGroups[q.group]||null:null;
const isMedia=q=>!!groupOf(q);
const synthOk=()=>typeof window!=='undefined'&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
function voice(){
 if(!synthOk())return null;
 const vs=(speechSynthesis.getVoices()||[]).filter(v=>/^en/i.test(v.lang));
 return vs.find(v=>/en[-_]GB|en[-_]US/i.test(v.lang))||vs[0]||null;
}
let slow=false;
function speak(g){
 if(!synthOk())return false;
 if(typeof VoicePrefs!=='undefined')return VoicePrefs.speak(g.text,{rate:g.rate||0.95,slow}).hasVoice;   // sotaque, voz e velocidade vêm de Settings
 const v=voice();
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(g.text);
 if(v)u.voice=v;
 u.lang=(v&&v.lang)||'en-GB'; u.rate=slow?0.7:(g.rate||0.95);
 speechSynthesis.speak(u);
 return !!v;
}
function stop(){try{if(synthOk())speechSynthesis.cancel()}catch(e){}}
window.addEventListener('hashchange',()=>{if(location.hash!=='#practice')stop()});

/* ---------- bloco mostrado acima da pergunta ---------- */
function block(q){
 const g=groupOf(q); if(!g)return '';
 if(g.type==='reading')return `<div class="pm-passage" lang="en">${esc(g.text)}</div>`;
 if(!synthOk())return `<p class="pm-note">Seu aparelho não tem voz para ler o áudio. Leia a transcrição abaixo.</p><div class="pm-passage" lang="en">${esc(g.text)}</div>`;
 return `<div class="pm-player"><button class="btn" type="button" data-pm="play">▶ Listen</button><button class="btn ghost" type="button" data-pm="slow" aria-pressed="${slow}">🐢 Slower</button><button class="btn ghost" type="button" data-pm="stop">■ Stop</button></div>
 <p class="pm-note" id="pmNote">Toque em Listen para ouvir. Você pode ouvir quantas vezes quiser. A transcrição fica disponível depois que você responder.</p>
 <details class="pm-transcript" id="pmTranscript" hidden><summary>Show transcript</summary><div class="pm-passage" lang="en">${esc(g.text)}</div></details>`;
}
function answered(q){
 const g=groupOf(q); if(!g||g.type!=='listening')return;
 const t=document.getElementById('pmTranscript'); if(t){t.hidden=false;t.open=true}
}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-pm]'); if(!b)return;
 const act=b.dataset.pm;
 if(act==='play'){
  const q=typeof practiceSession!=='undefined'?practiceSession[practiceIndex]:null, g=groupOf(q); if(!g)return;
  const ok=speak(g), note=document.getElementById('pmNote');
  if(ok&&note&&typeof VoicePrefs!=='undefined')note.textContent=VoicePrefs.describe()+' Para mudar, abra Settings.';
  if(!ok){
   const t=document.getElementById('pmTranscript'); if(t){t.hidden=false;t.open=true}
   if(note)note.textContent='Não encontrei uma voz em inglês neste aparelho. Use a transcrição.';
  }
 }else if(act==='slow'){slow=!slow;b.setAttribute('aria-pressed',String(slow))}
 else if(act==='stop')stop();
});

/* ---------- sessão: cada grupo de perguntas permanece junto ---------- */
function assemble(pool,amount,smart){
 const singles=[], byGroup=new Map();
 for(const q of pool){
  if(q.group){if(!byGroup.has(q.group))byGroup.set(q.group,[]);byGroup.get(q.group).push(q)}
  else singles.push([q]);
 }
 const units=[...singles,...byGroup.values()];
 let ordered;
 if(smart&&typeof smartScore==='function'){
  const now=Date.now(), target={};
  practiceTopicNames.forEach(t=>target[t]=targetLevel(t));
  const left=units.map(u=>({u,s:u.reduce((a,q)=>a+smartScore(q,target,now),0)/u.length})), w={}; ordered=[];
  while(left.length){
   let bi=0,bs=-1;
   for(let i=0;i<left.length;i++){const v=left[i].s*(w[left[i].u[0].topic]||1);if(v>bs){bs=v;bi=i}}
   const it=left.splice(bi,1)[0]; ordered.push(it.u); w[it.u[0].topic]=(w[it.u[0].topic]||1)*0.9;
  }
 }else ordered=shuffle(units);
 const picked=[]; let total=0;
 for(const u of ordered){
  if(total>=amount)break;
  if(total>0&&total+u.length>amount+2)continue;   // permite passar até 2 perguntas para não quebrar um grupo
  picked.push(u); total+=u.length;
 }
 return shuffle(picked).flat();
}
function note(s){
 if(s&&s.format==='written'&&(s.topic==='Reading Comprehension'||s.topic==='Listening Comprehension'))
  return 'Reading e Listening são só de múltipla escolha. Troque o tipo de resposta para Multiple choice.';
 return '';
}
return {block,answered,assemble,note,isMedia,stop,_speak:speak};
})();
