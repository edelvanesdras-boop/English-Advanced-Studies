/* =============================================================================
   WORD CAPTURE — salvar uma palavra no Vocabulary Bank a partir de qualquer tela
   -----------------------------------------------------------------------------
   1) Dentro do app: ao selecionar uma palavra ou expressão (até 6 palavras) em qualquer texto
      (Reading, transcrição, lições, tópicos, Writing Lab...), aparece uma barra
      "＋ Vocabulary Bank". O app preenche a palavra e a frase em que ela aparece.
   2) Copiar e colar: botão "Salvar o que copiei" no Vocabulary Bank (e "Colar" na janela de salvar).
   3) De outros apps (Android, com o app instalado): Compartilhar > English Advanced Studies.
      O texto chega pelo endereço ?text=... (share_target do manifest). Para não atrapalhar o que você estava lendo:
      - "Modo compartilhar": o app mostra só a confirmação (nada da tela inicial) e NÃO cria entradas no histórico,
        então o gesto de voltar do Android leva direto ao app anterior;
      - modo "Salvar direto" (padrão, em Settings): uma palavra é salva na hora e o app tenta se fechar sozinho
        (window.close funciona quando o app tem uma única entrada de histórico). Frases pedem a janela de salvar.
   O significado é opcional: dá para salvar agora e completar depois (Edit). Palavras repetidas não duplicam.

   Pontos de ligação:
     app-ux.js    AppUX.init() -> WordCapture.init()
   Dependências do app (em tempo de execução): vocabulary, uid(), saveVocabulary(), renderVocabulary(), AppUX.
   ============================================================================= */
const WordCapture=(()=>{
'use strict';
const css=`
#wcBar{position:fixed;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:55;display:flex;justify-content:center;padding:0 12px;pointer-events:none}
#wcBar[hidden]{display:none}
#wcBar .wc-in{pointer-events:auto;display:flex;align-items:center;gap:10px;max-width:min(520px,100%);padding:8px 10px 8px 14px;border:var(--bw2) solid var(--edge);border-radius:var(--rad-m);background:var(--card);color:var(--ink);box-shadow:var(--sh)}
#wcBar .wc-word{font-weight:800;font-size:.92rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
#wcBar .btn{min-height:44px;white-space:nowrap;padding:6px 14px}
dialog#wcSheet{border:var(--bw) solid var(--edge);border-radius:var(--rad);background:var(--card);color:var(--ink);box-shadow:var(--sh);max-width:min(480px,94vw);width:100%;padding:18px}
dialog#wcSheet::backdrop{background:rgba(10,12,40,.6)}
dialog#wcSheet h2{margin:0 0 10px;font-size:1.1rem}
dialog#wcSheet label{display:block;font-weight:800;font-size:.84rem;margin:10px 0 4px}
dialog#wcSheet input{width:100%;box-sizing:border-box}
.wc-line{display:flex;gap:8px;align-items:center}
.wc-line input{flex:1;min-width:0}
.wc-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}
.wc-dict{display:inline-flex;align-items:center;min-height:44px;font-size:.88rem}
.wc-note{margin:6px 0 0;font-size:.85rem;color:var(--muted)}
#wcPasteBtn{margin:0 0 12px}
/* modo compartilhar: esconde o app e mostra só a janela/confirmação */
html[data-share] body>*:not(#wcSheet):not(#wcShareDone){visibility:hidden}
#wcShareDone{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--bg)}
#wcShareDone[hidden]{display:none}
.wc-done-card{width:100%;max-width:420px;padding:22px;border:var(--bw) solid var(--edge);border-radius:var(--rad);background:var(--card);color:var(--ink);box-shadow:var(--sh);text-align:center}
.wc-done-ic{font-size:2.2rem;line-height:1;margin-bottom:6px}
.wc-done-card h2{margin:0 0 6px;font-size:1.15rem;overflow-wrap:anywhere}
.wc-done-card .wc-actions{justify-content:center}
`;
{const st=document.createElement('style');st.id='word-capture-css';st.textContent=css;document.head.appendChild(st)}
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAXWORDS=6, MAXLEN=60;
let bar=null, current=null, hideTimer=null;
const SHARE_KEY='englishStudiesShareModeV1';              // 'quick' (padrão) | 'ask'
const shareMode=()=>{try{return localStorage.getItem(SHARE_KEY)==='ask'?'ask':'quick'}catch(e){return 'quick'}};
let inShare=false, closeTimer=null, lastShared=null;
try{const q=new URLSearchParams(location.search); if(q.get('text')||q.get('title')||q.has('share'))document.documentElement.setAttribute('data-share','1')}catch(e){}

/* ---------- limpeza e frase de contexto ---------- */
function cleanWord(t){
 return String(t||'').replace(/\s+/g,' ').trim().replace(/^[“"'‘(\[]+/,'').replace(/[”"'’)\].,;:!?]+$/,'').trim();
}
function validWord(t){
 if(!t||t.length<2||t.length>MAXLEN)return false;
 if(!/[A-Za-zÀ-ÿ]/.test(t))return false;
 return t.split(' ').length<=MAXWORDS;
}
function sentenceFrom(full,start,end,word){
 const before=full.slice(0,start), after=full.slice(end);
 const b=Math.max(before.lastIndexOf('. '),before.lastIndexOf('! '),before.lastIndexOf('? '),before.lastIndexOf('\n'));
 const s0=b<0?0:b+2;
 const m=after.search(/[.!?](\s|$)/); const e0=m<0?full.length:end+m+1;
 let sent=full.slice(s0,e0).replace(/\s+/g,' ').trim();
 if(sent.length>300){
  const i=Math.max(0,sent.toLowerCase().indexOf(String(word).toLowerCase()));
  const a=Math.max(0,i-120), z=Math.min(sent.length,i+String(word).length+120);
  sent=(a>0?'… ':'')+sent.slice(a,z).trim()+(z<sent.length?' …':'');
 }
 return sent;
}
function sentenceFor(sentence,word){
 const norm=s=>cleanWord(s).toLowerCase();
 if(!sentence||norm(sentence)===norm(word))return '';
 return sentence;
}
function selectionInfo(){
 const ae=document.activeElement;
 if(ae&&ae.tagName==='TEXTAREA'&&ae.id==='writingText'){
  const raw=ae.value.slice(ae.selectionStart,ae.selectionEnd), w=cleanWord(raw);
  return validWord(w)?{word:w,sentence:sentenceFor(sentenceFrom(ae.value,ae.selectionStart,ae.selectionEnd,w),w)}:null;
 }
 if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return null;
 const sel=window.getSelection&&getSelection();
 if(!sel||sel.isCollapsed||!sel.rangeCount)return null;
 const range=sel.getRangeAt(0), anc=range.commonAncestorContainer, el=anc.nodeType===1?anc:anc.parentElement;
 if(!el||el.closest('#wcSheet,#wcBar,#uxToasts,#uxWelcome,button,input,textarea,select,header,.ux-subtabs'))return null;
 const raw=sel.toString(), w=cleanWord(raw);
 if(!validWord(w))return null;
 const block=el.closest('p,li,blockquote,.pm-passage,.qtext,.explanation,summary,td,dd,.vocab-example,.vocab-meaning')||el.closest('div')||el;
 let sentence='';
 try{
  const pre=document.createRange(); pre.selectNodeContents(block); pre.setEnd(range.startContainer,range.startOffset);
  const start=pre.toString().length;
  sentence=sentenceFor(sentenceFrom(block.textContent,start,start+raw.length,w),w);
 }catch(e){}
 return {word:w,sentence};
}

/* ---------- barra flutuante ---------- */
function ensureBar(){
 if(bar)return bar;
 bar=document.createElement('div'); bar.id='wcBar'; bar.hidden=true; bar.setAttribute('role','region'); bar.setAttribute('aria-label','Salvar palavra');
 bar.innerHTML='<div class="wc-in"><span class="wc-word" id="wcBarWord"></span><button class="btn" type="button" data-wc="open">＋ Vocabulary Bank</button></div>';
 // evita que tocar na barra desfaça a seleção antes do clique
 bar.addEventListener('pointerdown',e=>{e.preventDefault();clearTimeout(hideTimer)});
 bar.addEventListener('mousedown',e=>e.preventDefault());
 document.body.appendChild(bar); return bar;
}
function showBar(info){
 ensureBar(); clearTimeout(hideTimer); current=info;
 $('wcBarWord').textContent='“'+info.word+'”'; bar.hidden=false;
}
function hideBar(now){
 clearTimeout(hideTimer);
 const go=()=>{if(bar)bar.hidden=true;current=null};
 if(now)go(); else hideTimer=setTimeout(go,700);
}
let selTimer=null;
function onSelection(){
 clearTimeout(selTimer);
 selTimer=setTimeout(()=>{
  if($('wcSheet')&&$('wcSheet').open)return;
  const info=selectionInfo();
  if(info)showBar(info); else if(current)hideBar(false);
 },180);
}

/* ---------- janela de salvar ---------- */
function dictUrl(w){return 'https://dictionary.cambridge.org/dictionary/english/'+encodeURIComponent(String(w||'').toLowerCase().trim().replace(/\s+/g,'-'))}
function ensureSheet(){
 let d=$('wcSheet'); if(d)return d;
 d=document.createElement('dialog'); d.id='wcSheet'; d.setAttribute('aria-label','Salvar no Vocabulary Bank');
 d.innerHTML=`<form id="wcForm" autocomplete="off">
  <h2>Salvar no Vocabulary Bank</h2>
  <label for="wcWord">Palavra ou expressão</label>
  <div class="wc-line"><input id="wcWord" maxlength="120" placeholder="Word or expression…" required><button class="btn ghost" type="button" data-wc="paste">📋 Colar</button></div>
  <label for="wcMeaning">Significado <span class="eas-muted">(opcional, pode completar depois)</span></label>
  <input id="wcMeaning" maxlength="240" placeholder="Significado…">
  <a class="wc-dict" id="wcDict" target="_blank" rel="noopener" href="#">Ver no dicionário ↗</a>
  <label for="wcExample">Frase de exemplo</label>
  <input id="wcExample" maxlength="400" placeholder="Uma frase com a palavra…">
  <p class="wc-note" id="wcNote" aria-live="polite"></p>
  <div class="wc-actions"><button class="btn ghost" type="button" data-wc="cancel">Cancelar</button><button class="btn" type="submit">Salvar</button></div>
 </form>`;
 document.body.appendChild(d);
 d.addEventListener('click',e=>{
  const b=e.target.closest('[data-wc]'); if(!b)return;
  if(b.dataset.wc==='cancel'){d.close();if(inShare)closeNow()} else if(b.dataset.wc==='paste')paste();
 });
 $('wcWord').addEventListener('input',()=>{$('wcDict').href=dictUrl($('wcWord').value)});
 $('wcForm').addEventListener('submit',e=>{
  e.preventDefault();
  const w=cleanWord($('wcWord').value)||$('wcWord').value.trim();
  if(!w)return;
  if(inShare){const r=addEntry(w,$('wcMeaning').value.trim(),$('wcExample').value.trim());d.close();showDone(r);return}
  if(save(w,$('wcMeaning').value.trim(),$('wcExample').value.trim())){d.close();try{getSelection().removeAllRanges()}catch(_){};hideBar(true)}
  else d.close();
 });
 return d;
}
function openSheet(v){
 v=v||{}; const d=ensureSheet();
 $('wcWord').value=v.word||''; $('wcMeaning').value=v.meaning||''; $('wcExample').value=v.example||''; $('wcNote').textContent=v.note||'';
 $('wcDict').href=dictUrl(v.word||'');
 const sb=d.querySelector('button[type=submit]'); if(sb)sb.textContent=inShare?'Salvar e voltar':'Salvar';
 hideBar(true);
 if(!d.open)(d.showModal?d.showModal():d.setAttribute('open',''));
 setTimeout(()=>{const f=v.word?$('wcMeaning'):$('wcWord'); if(f)f.focus()},50);
}
function addEntry(word,meaning,example){
 word=String(word).slice(0,120);
 const key=word.toLowerCase();
 const dup=vocabulary.find(v=>String(v.word).trim().toLowerCase()===key);
 if(dup)return {ok:false,dup:true,word};
 const now=Date.now();
 const entry={id:uid(),word,meaning:String(meaning||'').slice(0,240),example:String(example||'').slice(0,400),level:'B2',category:'General',topic:0,createdAt:now,updatedAt:now};
 vocabulary.push(entry); saveVocabulary(); renderVocabulary();
 return {ok:true,dup:false,entry,word};
}
function removeEntry(id){
 const i=vocabulary.findIndex(v=>v.id===id); if(i>=0)vocabulary.splice(i,1);
 saveVocabulary(); renderVocabulary();
}
function save(word,meaning,example){
 const r=addEntry(word,meaning,example);
 if(r.dup){
  AppUX.toast(`“${r.word}” já está no Vocabulary Bank.`,{label:'Abrir',ms:6000,action:()=>{
   location.hash='#vocabulary';
   setTimeout(()=>{const s=$('vocabSearch'); if(s){s.value=r.word;s.dispatchEvent(new Event('input'))}},200);
  }});
  return false;
 }
 AppUX.undo(`“${r.word}” salva no Vocabulary Bank.`,()=>removeEntry(r.entry.id));
 return true;
}
/* ---------- modo compartilhar: confirmação mínima e volta ao app anterior ---------- */
function ensureDone(){
 let d=$('wcShareDone'); if(d)return d;
 d=document.createElement('div'); d.id='wcShareDone'; d.hidden=true; d.setAttribute('role','alertdialog'); d.setAttribute('aria-live','polite');
 d.innerHTML=`<div class="wc-done-card"><div class="wc-done-ic" id="wcDoneIc">✓</div><h2 id="wcDoneTitle"></h2><p class="wc-note" id="wcDoneSub"></p>
  <p class="wc-note" id="wcDoneBack" hidden>Se o app não fechou sozinho, volte ao que você estava lendo com o gesto (ou botão) de voltar do celular, ou pelos apps recentes.</p>
  <div class="wc-actions"><button class="btn ghost" type="button" data-wc="undoShare" id="wcDoneUndo" hidden>Desfazer</button><button class="btn ghost" type="button" data-wc="openApp">Abrir o app</button><button class="btn" type="button" data-wc="closeShare">Voltar</button></div></div>`;
 document.body.appendChild(d); return d;
}
function closeNow(){
 clearTimeout(closeTimer);
 try{window.close()}catch(e){}
 setTimeout(()=>{const b=$('wcDoneBack'); if(inShare&&b&&!$('wcShareDone').hidden)b.hidden=false},500);
}
function showDone(r){
 const d=ensureDone(); inShare=true; lastShared=r.entry||null;
 $('wcDoneIc').textContent='✓'; $('wcDoneBack').hidden=true;
 $('wcDoneTitle').textContent=r.dup?`“${r.word}” já está no Vocabulary Bank`:`“${r.word}” salva`;
 $('wcDoneSub').textContent=r.dup?'Nada foi duplicado.':'No Vocabulary Bank. Você pode completar o significado depois.';
 $('wcDoneUndo').hidden=!r.entry; d.hidden=false;
 clearTimeout(closeTimer); closeTimer=setTimeout(closeNow,1100);
}
function leaveShare(){inShare=false; clearTimeout(closeTimer); document.documentElement.removeAttribute('data-share'); const d=$('wcShareDone'); if(d)d.hidden=true}
/* ---------- colar ---------- */
function fromText(raw){
 const t=String(raw||'').replace(/https?:\/\/\S+/g,' ').replace(/\s+/g,' ').trim();
 const w=cleanWord(t);
 if(validWord(w))return {word:w};
 return {word:'',example:t.slice(0,400)};
}
async function paste(){
 const note=$('wcNote');
 try{
  const t=await navigator.clipboard.readText();
  if(!t||!t.trim()){if(note)note.textContent='A área de transferência está vazia.';return}
  const v=fromText(t); $('wcWord').value=v.word; if(v.example)$('wcExample').value=v.example;
  $('wcDict').href=dictUrl(v.word); if(note)note.textContent=v.word?'':'O texto colado é longo: coloquei em "Frase de exemplo". Digite a palavra.';
  (v.word?$('wcMeaning'):$('wcWord')).focus();
 }catch(e){
  if(note)note.textContent='Não consegui ler a área de transferência. Cole no campo com o menu do teclado.';
  $('wcWord').focus();
 }
}
async function openFromClipboard(){
 openSheet({}); await paste();
}
/* ---------- compartilhar de outros apps (Android) ---------- */
function handleShare(){
 let p; try{p=new URLSearchParams(location.search)}catch(e){return}
 const text=p.get('text')||p.get('title')||'';
 if(!text&&!p.has('share'))return;
 // limpa ?text=... sem criar entrada de histórico e sem mudar de tela (assim, "voltar" sai direto do app)
 try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
 document.documentElement.setAttribute('data-share','1'); inShare=true;
 setTimeout(()=>{ if(!($('wcSheet')&&$('wcSheet').open)&&($('wcShareDone')?$('wcShareDone').hidden:true))leaveShare() },6000);   // rede de segurança
 const v=fromText(text);
 if(v.word&&shareMode()==='quick'){showDone(addEntry(v.word,'',''));return}
 openSheet(Object.assign({note:'Texto recebido por Compartilhar.'},v));
}
/* ---------- init ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-wc]'); if(!b||b.closest('#wcSheet'))return;
 if(b.dataset.wc==='closeShare'){closeNow();return}
 if(b.dataset.wc==='openApp'){leaveShare();location.hash='#vocabulary';return}
 if(b.dataset.wc==='undoShare'){if(lastShared)removeEntry(lastShared.id);lastShared=null;clearTimeout(closeTimer);$('wcDoneIc').textContent='↩';$('wcDoneTitle').textContent='Palavra removida';$('wcDoneSub').textContent='Nada foi salvo.';$('wcDoneUndo').hidden=true;return}
 if(b.dataset.wc==='open'&&current)openSheet({word:current.word,example:current.sentence});
 else if(b.dataset.wc==='clip')openFromClipboard();
});
function buildSettingsBox(){
 const grid=document.querySelector('#view-settings .setgrid'); if(!grid||$('wcBox'))return;
 const sec=document.createElement('section'); sec.className='box'; sec.id='wcBox'; sec.setAttribute('aria-label','Salvar palavras de outros apps');
 sec.innerHTML=`<h3>📥 Salvar palavras de outros apps</h3>
 <h4 class="seth">Ao compartilhar uma palavra (Android)</h4>
 <div class="plfilter big" role="group" aria-label="Ao compartilhar"><button type="button" data-share-mode="quick" aria-pressed="false">Salvar direto</button><button type="button" data-share-mode="ask" aria-pressed="false">Perguntar antes</button></div>
 <p class="note">Salvar direto: a palavra é salva na hora e o app tenta fechar sozinho para você continuar lendo. O significado pode ser completado depois. Frases sempre abrem a janela de salvar.</p>`;
 grid.appendChild(sec);
 const sync=()=>sec.querySelectorAll('[data-share-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shareMode===shareMode())));
 sec.addEventListener('click',e=>{const b=e.target.closest('[data-share-mode]'); if(!b)return; try{localStorage.setItem(SHARE_KEY,b.dataset.shareMode)}catch(_){} sync()});
 sync();
}
function init(){
 if(init.done)return; init.done=true;
 buildSettingsBox();
 document.addEventListener('selectionchange',onSelection);
 document.addEventListener('mouseup',onSelection); document.addEventListener('keyup',onSelection); document.addEventListener('touchend',onSelection);
 window.addEventListener('hashchange',()=>hideBar(true));
 const f=$('vocabForm');
 if(f&&!$('wcPasteBtn')){const b=document.createElement('button');b.type='button';b.id='wcPasteBtn';b.className='btn ghost';b.dataset.wc='clip';b.textContent='📋 Salvar o que copiei';f.insertAdjacentElement('beforebegin',b)}
 handleShare();
}
return {init,openSheet,save,selectionInfo,fromText,_sentenceFrom:sentenceFrom};
})();
