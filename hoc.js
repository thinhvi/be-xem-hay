/* ===== Phần Học: thẻ từ, đố hình, nói theo, truyện đọc cùng, lồng tiếng =====
   Dùng chung biến của index.html: S, save, kid, esc, $, ENT, enTopic, render, years, shuffle.
   Hình là emoji, giọng là giọng máy của iPad/điện thoại, truyện tự viết → không dùng nội dung của ai. */
(function(){
const W=window.WORDS, ST=window.STORIES;
const NOUN=['convat','doan','quanao','xe','nha','cothe','noichon','hinh'];
const PRAISE=['Great job!','Well done!','Super!','Awesome!','Good job!','Wonderful!'];
const LV=['⚪','👀','🌱','✅'], LVT=['Chưa học','Đã gặp','Đang thuộc','Đã thuộc'];

/* ---------- Lưu tiến độ của từng bé ---------- */
function L(){S.learn=S.learn||{};return S.learn[kid().id]||(S.learn[kid().id]={w:{},st:{},stars:0})}
const wkey=(t,w)=>t+':'+w[0];
function wst(t,w){const m=L().w,k=wkey(t,w);return m[k]||(m[k]={seen:0,ok:0,bad:0,said:0})}
function level(o){if(!o||!(o.seen||o.ok||o.said))return 0;if(o.ok>=2&&o.said>=2)return 3;if(o.ok>=2||o.said>=2)return 2;return 1}
function topicStat(t){const ws=W[t]||[];let d=0,g=0;ws.forEach(w=>{const l=level(L().w[wkey(t,w)]);if(l===3)d++;if(l>=2)g++});return{n:ws.length,done:d,going:g}}
function curTopic(){const k=kid();return (k.learnTopic&&W[k.learnTopic])?k.learnTopic:(enTopic(k)&&W[enTopic(k)]?enTopic(k):'chao')}

/* ---------- Ghi âm lưu trong máy (IndexedDB), không gửi đi đâu ---------- */
let dbp=null;
function db(){return dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('bexemhay_rec',1);r.onupgradeneeded=()=>r.result.createObjectStore('rec');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))}
async function recPut(k,b){try{const d=await db();await new Promise((res,rej)=>{const tx=d.transaction('rec','readwrite');tx.objectStore('rec').put(b,k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}catch(e){}}
async function recGet(k){try{const d=await db();return await new Promise(res=>{const q=d.transaction('rec').objectStore('rec').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})}catch(e){return null}}

/* ---------- Giọng đọc tiếng Anh ---------- */
let enV=null;
function pickVoice(){const vs=speechSynthesis.getVoices();const us=vs.filter(v=>/^en[-_]US/i.test(v.lang));
  return us.find(v=>/Samantha|Ava|Allison|Susan|Nicky/i.test(v.name))||us.find(v=>v.localService)||us[0]||vs.find(v=>/^en/i.test(v.lang))||null}
try{speechSynthesis.addEventListener('voiceschanged',()=>{enV=pickVoice()})}catch(e){}
function speak(text,o={}){return new Promise(res=>{try{
  const u=new SpeechSynthesisUtterance(text);u.lang='en-US';enV=enV||pickVoice();if(enV)u.voice=enV;
  u.rate=o.r||.8;u.pitch=o.p||1.1;let done=false;
  const fin=()=>{if(done)return;done=true;clearTimeout(to);res()};
  const to=setTimeout(fin,1800+text.split(/\s+/).length*650/u.rate);
  u.onend=fin;u.onerror=fin;if(o.onb)u.onboundary=o.onb;
  speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){res()}})}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function ding(ok){try{const a=new (window.AudioContext||window.webkitAudioContext)();(ok?[660,880,1320]:[300,240]).forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.type=ok?'sine':'triangle';o.frequency.value=f;o.connect(g);g.connect(a.destination);const t=a.currentTime+i*.12;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.start(t);o.stop(t+.25)})}catch(e){}}

/* ---------- Micro ---------- */
let mic=null, curAudio=null;
async function micOpen(){if(mic)return mic;try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){mic=null}return mic}
function micClose(){if(mic){mic.getTracks().forEach(t=>t.stop());mic=null}}
function record(ms){return new Promise(res=>{
  if(!mic||!window.MediaRecorder)return wait(ms).then(()=>res(null));
  let r;try{r=new MediaRecorder(mic)}catch(e){return wait(ms).then(()=>res(null))}
  const ch=[];r.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  r.onstop=()=>res(ch.length?new Blob(ch,{type:r.mimeType||'audio/mp4'}):null);
  r.start();setTimeout(()=>{try{r.stop()}catch(e){res(null)}},ms)})}
function playBlob(b){return new Promise(res=>{if(!b)return res();const u=URL.createObjectURL(b),a=new Audio(u);curAudio=a;let done=false;
  const fin=()=>{if(done)return;done=true;URL.revokeObjectURL(u);res()};a.onended=fin;a.onerror=fin;a.play().catch(fin);setTimeout(fin,15000)})}
const recMs=t=>Math.min(6000,1700+t.split(/\s+/).length*550);

/* ---------- Khung màn hình cho con ---------- */
let RUN=0, A=null;
function openShell(){
  $('#overlay').innerHTML=`<div class="lk"><div class="lktop"><span class="lkstar" id="lkstar">⭐ ${L().stars}</span><span id="lkprog"></span><button class="lkexit" onclick="H.exit()">Bố mẹ dừng</button></div><div class="lkbody" id="lkbody"></div></div>`;
  try{speechSynthesis.getVoices()}catch(e){}
}
const body=h=>{const b=$('#lkbody');if(b)b.innerHTML=h};
function star(){L().stars++;save();const s=$('#lkstar');if(s){s.textContent='⭐ '+L().stars;s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop')}}
function dots(n,i){return `<div class="lkdots">${Array.from({length:n},(_,j)=>`<i class="${j<i?'done':j===i?'on':''}"></i>`).join('')}</div>`}
function disp(t,w,cls='lkemo'){return t==='chu'?`<div class="lkletter">${esc(w[0])}${esc(w[0].toLowerCase())}</div>`:`<div class="${cls}" id="emo">${w[2]}</div>`}
function stopAll(){RUN++;try{speechSynthesis.cancel()}catch(e){}try{curAudio&&curAudio.pause()}catch(e){}}
function exit(force){
  if(!force&&A&&!A.finished&&!confirm('Dừng phần học bây giờ?'))return;
  stopAll();micClose();A=null;$('#overlay').innerHTML='';render()}
function finish(msg,again){
  stopAll();A.finished=true;star();ding(true);
  body(`<div class="lkdone"><div class="lkbig">🌟</div><h1>Great job!</h1><p>${msg}</p>
   <div class="lkbar"><button class="lkbtn ghost" onclick="${again}">🔁 Chơi lại</button><button class="lkbtn" onclick="H.exit(true)">✅ Xong rồi</button></div></div>`);
  speak('Great job!',{p:1.2})}
const emoOn=on=>{const e=$('#emo');if(e)e.classList.toggle('talk',on)};

/* ---------- 1. Thẻ từ ---------- */
function startCards(t){A={type:'the',t,list:W[t],i:0};openShell();showCard()}
function showCard(){
  const w=A.list[A.i];
  body(`<div class="lkcard" onclick="H.sayCard()">${disp(A.t,w)}<div class="lkword">${A.t==='chu'?esc(w[3].replace(/\.$/,'')):esc(w[0])}</div><div class="lkvi">${esc(w[1])}</div></div>
   <div class="lknav"><button class="lkarrow" onclick="H.go(-1)" style="${A.i?'':'visibility:hidden'}">◀</button>${dots(A.list.length,A.i)}<button class="lkarrow go" onclick="H.go(1)">▶</button></div>`);
  wst(A.t,w).seen++;save();setTimeout(sayCard,350)}
async function sayCard(){
  const my=++RUN,w=A.list[A.i];emoOn(true);
  await speak(w[0],{r:.75});if(my!==RUN)return;await wait(450);if(my!==RUN)return;
  await speak(w[0],{r:.75});if(my!==RUN)return;await wait(400);if(my!==RUN)return;
  await speak(w[3],{r:.8});if(my!==RUN)return;emoOn(false)}
function go(d){stopAll();const n=A.i+d;if(n<0)return;if(n>=A.list.length){A.type==='the'?finish(`Con đã xem ${A.list.length} từ chủ đề ${ENT[A.t]}`,`H.cards('${A.t}')`):finish(`Con đã nói theo ${A.list.length} từ chủ đề ${ENT[A.t]}`,`H.sayGo('${A.t}')`);return}A.i=n;
  if(A.type==='the')showCard();else showSay()}

/* ---------- 2. Đố hình ---------- */
function nOpt(){const y=years(kid());return y<3?2:y<4.5?3:4}
function promptFor(t,w){const x=w[0];
  if(t==='chu')return `Where is the letter ${x}?`;
  if(t==='so')return `Where is number ${x}?`;
  if(t==='mau')return `Where is ${x}?`;
  if(NOUN.includes(t))return /(s|feet|teeth)$/.test(x)&&!/(bus|dress)$/.test(x)?`Where are the ${x}?`:`Where is the ${x}?`;
  return `Which one is ${x}?`}
function startQuiz(t){const ws=W[t];A={type:'do',t,list:shuffle(ws.slice()).slice(0,Math.min(6,ws.length)),i:0,right:0};openShell();showQ()}
function showQ(){
  const w=A.list[A.i],others=shuffle(W[A.t].filter(x=>x!==w)).slice(0,nOpt()-1);
  A.opts=shuffle([w,...others]);A.miss=0;A.lock=false;A.prompt=promptFor(A.t,w);
  body(`<button class="lkask" onclick="H.ask()">🔊 <span>${esc(A.prompt)}</span></button>
   <div class="lkopts n${A.opts.length}">${A.opts.map((o,j)=>`<button class="lkopt" id="opt${j}" onclick="H.pick(${j})">${A.t==='chu'?`<b class="lkletter sm">${esc(o[0])}</b>`:o[2]}</button>`).join('')}</div>
   ${dots(A.list.length,A.i)}`);
  setTimeout(ask,400)}
async function ask(){const my=++RUN;await speak(A.prompt,{r:.78});if(my!==RUN)return}
async function pick(j){
  if(A.lock)return;const w=A.list[A.i],o=A.opts[j],el=$('#opt'+j);
  if(o===w){
    A.lock=true;stopAll();const my=RUN;wst(A.t,w).ok++;A.right++;save();star();ding(true);
    A.opts.forEach((_,x)=>{const e=$('#opt'+x);if(e)e.classList.add(x===j?'right':'fade')});
    await speak('Yes! '+w[3],{r:.8});if(my!==RUN)return;await wait(500);if(my!==RUN)return;
    A.i++;if(A.i>=A.list.length)finish(`Con chọn đúng ${A.right}/${A.list.length} câu`,`H.quiz('${A.t}')`);else showQ();
  }else{
    wst(A.t,w).bad++;save();ding(false);A.miss++;
    if(el){el.classList.remove('wrong');void el.offsetWidth;el.classList.add('wrong')}
    if(A.miss>=2){const c=A.opts.indexOf(w),e=$('#opt'+c);if(e)e.classList.add('hint')}
    const my=++RUN;await speak('Try again. '+A.prompt,{r:.78});if(my!==RUN)return}}

/* ---------- 3. Nói theo ---------- */
async function startSay(t){A={type:'noi',t,list:W[t],i:0};openShell();body('<div class="lkhint">🎙️ Đang mở micro…</div>');
  await micOpen();if(!A)return;A.nomic=!mic;showSay()}
function setMic(ic,txt,cls){const m=$('#mic'),h=$('#hint');if(m){m.textContent=ic;m.className='lkmic '+(cls||'')}if(h)h.textContent=txt}
async function showSay(){
  const my=++RUN,w=A.list[A.i];
  body(`<div class="lkcard sm">${disp(A.t,w)}<div class="lkword">${esc(w[0])}</div></div>
   <div class="row" style="gap:16px;align-items:center"><div class="lkmic" id="mic">👂</div><div class="lkhint" id="hint">Con nghe nhé</div></div>
   ${A.nomic?'<div class="small" style="color:#9a6b55">Chưa mở được micro: con cứ nói to, app không ghi âm.</div>':''}
   <div class="lknav"><button class="lkarrow" onclick="H.go(-1)" style="${A.i?'':'visibility:hidden'}">◀</button><button class="lkarrow" onclick="H.say()">🔁</button><button class="lkarrow go" onclick="H.go(1)">▶</button></div>`);
  await wait(300);if(my!==RUN)return;
  emoOn(true);await speak(w[0],{r:.72});if(my!==RUN)return;await wait(350);if(my!==RUN)return;
  await speak(w[0],{r:.72});if(my!==RUN)return;emoOn(false);
  setMic('🎙️','Đến lượt con nói!','rec');
  const b=await record(recMs(w[0]));if(my!==RUN)return;
  if(b){setMic('🔊','Giọng của con nè!','play');await playBlob(b);if(my!==RUN)return;recPut(`${kid().id}|w|${wkey(A.t,w)}`,b);wst(A.t,w).rec=1}
  wst(A.t,w).said++;save();star();
  const p=PRAISE[Math.random()*PRAISE.length|0];setMic('🌟',p,'ok');ding(true);
  await speak(p,{p:1.25});if(my!==RUN)return;await wait(700);if(my!==RUN)return;
  go(1)}

/* ---------- Truyện: dựng trang ---------- */
function emos(s){try{if(window.Intl&&Intl.Segmenter)return [...new Intl.Segmenter('en',{granularity:'grapheme'}).segment(s)].map(x=>x.segment)}catch(e){}
  return s.match(/\p{Extended_Pictographic}(️|‍\p{Extended_Pictographic})*/gu)||[s]}
function tokens(text){const out=[];const re=/\S+/g;let m;while((m=re.exec(text)))out.push({w:m[0],at:m.index});return out}
function pageHtml(s,pi,opt={}){
  const pg=s.pages[pi];
  return `<div class="lkpage"><div class="lkscene" style="background:${pg.bg}">${emos(pg.s).map(e=>`<span class="se" data-e="${e}">${e}</span>`).join('')}</div>
   <div class="lklines">${pg.l.map(([r,en,vi],j)=>{const c=s.cast[r]||s.cast.n,me=opt.role===r;
     return `<div class="ln ${me?'me':''}" id="ln${j}"><span class="who">${c.e}</span><div><div class="tx">${tokens(en).map((t,n)=>`<span class="wd" id="w${j}_${n}" onclick="H.word(event,this)">${esc(t.w)}</span>`).join(' ')}</div>${me?'<div class="lvi" style="color:var(--pri-d);font-weight:700">🎙️ Lượt của con</div>':''}${A.vi?`<div class="lvi">${esc(vi)}</div>`:''}</div></div>`}).join('')}</div></div>`}
function talk(s,r){document.querySelectorAll('.se').forEach(e=>e.classList.toggle('talk',!!r&&s.cast[r]&&e.dataset.e===s.cast[r].e))}
function lineOn(j){document.querySelectorAll('.ln').forEach((e,x)=>e.classList.toggle('on',x===j));document.querySelectorAll('.wd.hl').forEach(e=>e.classList.remove('hl'))}
async function sayLine(s,j,line){
  const [r,en]=line,c=s.cast[r]||s.cast.n,tk=tokens(en);
  return speak(en,{p:c.p,r:c.r,onb:e=>{if(e.name&&e.name!=='word')return;const ci=e.charIndex;let n=0;tk.forEach((t,x)=>{if(t.at<=ci)n=x});
    document.querySelectorAll('.wd.hl').forEach(x=>x.classList.remove('hl'));const el=$(`#w${j}_${n}`);if(el)el.classList.add('hl')}})}
function word(ev,el){ev.stopPropagation();stopAll();speak(el.textContent.replace(/[^\w']/g,''),{r:.7})}

/* ---------- 4. Đọc truyện cùng con ---------- */
function startRead(id){const s=ST.find(x=>x.id===id);A={type:'doc',s,i:0,auto:true,vi:!!(A&&A.vi)};openShell();showPage()}
function readBar(){return `<div class="lknav"><button class="lkarrow" onclick="H.page(-1)" style="${A.i?'':'visibility:hidden'}">◀</button>
  <div class="lkbar"><button class="lkmini" onclick="H.readPage()">🔊 Đọc lại</button><button class="lkmini ${A.auto?'on':''}" onclick="H.toggle('auto')">📖 Tự lật trang</button><button class="lkmini ${A.vi?'on':''}" onclick="H.toggle('vi')">🇻🇳 Nghĩa</button></div>
  <button class="lkarrow go" onclick="H.page(1)">▶</button></div>`}
function showPage(){$('#lkprog').innerHTML=dots(A.s.pages.length,A.i);body(pageHtml(A.s,A.i)+readBar());setTimeout(readPage,400)}
async function readPage(){
  const my=++RUN,s=A.s,pg=s.pages[A.i];
  for(let j=0;j<pg.l.length;j++){if(my!==RUN)return;lineOn(j);talk(s,pg.l[j][0]);await sayLine(s,j,pg.l[j]);if(my!==RUN)return;await wait(450)}
  talk(s,null);lineOn(-1);
  if(A.auto){await wait(1100);if(my!==RUN)return;page(1)}}
function page(d){stopAll();const n=A.i+d;if(n<0)return;
  if(n>=A.s.pages.length){const st=L().st[A.s.id]||(L().st[A.s.id]={});st.read=(st.read||0)+1;save();finish(`The End! Con đã nghe hết truyện “${esc(A.s.t)}”`,`H.read('${A.s.id}')`);return}
  A.i=n;showPage()}
function toggle(k){A[k]=!A[k];if(A.type==='doc'){stopAll();body(pageHtml(A.s,A.i)+readBar());if(k==='vi')readPage()}}

/* ---------- 5. Lồng tiếng: con nói thay 1 nhân vật ---------- */
function startDub(id){
  const s=ST.find(x=>x.id===id);A={type:'dub',s,i:0,model:true,recs:{}};openShell();
  const roles=Object.keys(s.cast).filter(r=>r!=='n');
  const cnt=r=>s.pages.reduce((a,p)=>a+p.l.filter(l=>l[0]===r).length,0);
  body(`<h1 class="lkh">🎭 Con muốn làm ai?</h1><div class="roles">${roles.map(r=>`<button onclick="H.dubGo('${r}')"><span>${s.cast[r].e}</span>${esc(s.cast[r].name)}<small>${cnt(r)} câu</small></button>`).join('')}</div>
   <div class="lkbar"><button class="lkmini on" id="mdl" onclick="H.model(this)">🔈 Máy nói mẫu trước</button></div>
   <p class="lksub">Các vai khác máy đọc. Đến câu của nhân vật con chọn, con nói thay, app ghi âm lại để cuối cùng xem “phim” có giọng của con.</p>`);
  speak('Who do you want to be?')}
async function dubGo(role){A.role=role;body('<div class="lkhint">🎙️ Đang mở micro…</div>');await micOpen();if(!A)return;A.nomic=!mic;dubPage()}
async function dubPage(){
  const my=++RUN,s=A.s,pg=s.pages[A.i];$('#lkprog').innerHTML=dots(s.pages.length,A.i);
  body(pageHtml(s,A.i,{role:A.role})+`<div class="row" style="gap:14px;align-items:center;justify-content:center"><div class="lkmic" id="mic">👂</div><div class="lkhint" id="hint">Con nghe nhé</div></div>${A.nomic?'<div class="small" style="color:#9a6b55;text-align:center">Chưa mở được micro: con cứ nói, phim sẽ dùng giọng máy.</div>':''}`);
  await wait(400);
  for(let j=0;j<pg.l.length;j++){
    if(my!==RUN)return;const line=pg.l[j];lineOn(j);talk(s,line[0]);
    if(line[0]===A.role){
      if(A.model){setMic('👂','Nghe mẫu nhé','');await sayLine(s,j,line);if(my!==RUN)return;await wait(300)}
      setMic('🎙️','Con nói nào!','rec');const b=await record(recMs(line[1]));if(my!==RUN)return;
      const key=A.i+'_'+j;A.recs[key]=b;if(b)recPut(`${kid().id}|d|${s.id}|${A.role}|${key}`,b);
      setMic('🌟',PRAISE[Math.random()*PRAISE.length|0],'ok');star();ding(true);await wait(700);
    }else{setMic('👂','Con nghe nhé','');await sayLine(s,j,line)}
    if(my!==RUN)return;await wait(400)}
  talk(s,null);
  if(A.i<s.pages.length-1){A.i++;dubPage();return}
  const st=L().st[s.id]||(L().st[s.id]={});st.dub=(st.dub||0)+1;st.role=A.role;save();
  A.finished=true;star();ding(true);
  body(`<div class="lkdone"><div class="lkbig">🎬</div><h1>Xong rồi!</h1><p>Con đã lồng tiếng cho ${s.cast[A.role].e} ${esc(s.cast[A.role].name)}</p>
   <div class="lkbar"><button class="lkbtn" onclick="H.play()">▶ Xem phim của con</button><button class="lkbtn ghost" onclick="H.dub('${s.id}')">🔁 Làm lại</button><button class="lkbtn ghost" onclick="H.exit(true)">✅ Xong</button></div></div>`);
  speak('Great job! Let us watch your movie!')}
// Phát lại cả truyện: vai của con dùng giọng con đã ghi, vai khác máy đọc
async function dubPlay(){
  const my=++RUN,s=A.s;A.finished=false;
  for(let i=0;i<s.pages.length;i++){
    if(my!==RUN)return;$('#lkprog').innerHTML=dots(s.pages.length,i);body(pageHtml(s,i,{role:A.role}));await wait(500);
    for(let j=0;j<s.pages[i].l.length;j++){
      if(my!==RUN)return;const line=s.pages[i].l[j];lineOn(j);talk(s,line[0]);
      if(line[0]===A.role&&A.recs[i+'_'+j])await playBlob(A.recs[i+'_'+j]);else await sayLine(s,j,line);
      if(my!==RUN)return;await wait(350)}
    await wait(600)}
  A.finished=true;
  body(`<div class="lkdone"><div class="lkbig">🍿</div><h1>The End!</h1><p>Phim “${esc(s.t)}” với giọng của con</p>
   <div class="lkbar"><button class="lkbtn ghost" onclick="H.play()">▶ Xem lại</button><button class="lkbtn" onclick="H.exit(true)">✅ Xong</button></div></div>`)}
// Mở lại phim đã lồng tiếng từ trang bố mẹ
async function movie(id){
  const s=ST.find(x=>x.id===id),st=L().st[id];if(!st||!st.role)return;
  A={type:'dub',s,role:st.role,recs:{},i:0};openShell();body('<div class="lkhint">Đang mở phim…</div>');
  for(let i=0;i<s.pages.length;i++)for(let j=0;j<s.pages[i].l.length;j++)if(s.pages[i].l[j][0]===st.role)A.recs[i+'_'+j]=await recGet(`${kid().id}|d|${id}|${st.role}|${i}_${j}`);
  dubPlay()}

/* ---------- In thẻ từ / in truyện ---------- */
function doPrint(html){let el=$('#printarea');if(!el){el=document.createElement('div');el.id='printarea';document.body.appendChild(el)}el.innerHTML=html;setTimeout(()=>window.print(),100)}
function printCards(t){doPrint(`<h1 class="prh">${ENT[t]}</h1><div class="prcards">${W[t].map(w=>`<div class="prc"><div class="pe">${t==='chu'?w[0]+w[0].toLowerCase():w[2]}</div><b>${esc(w[0])}</b><small>${esc(w[1])}</small></div>`).join('')}</div>`)}
function printStory(id){const s=ST.find(x=>x.id===id);
  doPrint(`<div class="prcover"><div class="pe">${s.cover}</div><h1>${esc(s.t)}</h1><p>${esc(s.vi)}</p></div>${s.pages.map((p,i)=>`<div class="prp"><div class="prs">${p.s}</div>${p.l.map(([r,en,vi])=>`<p><span>${(s.cast[r]||s.cast.n).e}</span> <b>${esc(en)}</b><br><i>${esc(vi)}</i></p>`).join('')}<div class="prn">${i+1}</div></div>`).join('')}`)}

/* ---------- Trang “Học” của bố mẹ ---------- */
function setTopic(t){kid().learnTopic=t;save();render()}
function preview(t,i){const w=W[t][i];stopAll();speak(w[0],{r:.75})}
async function mine(t,i){const w=W[t][i];stopAll();const b=await recGet(`${kid().id}|w|${wkey(t,w)}`);if(b)playBlob(b)}
function hocView(){
  const k=kid();
  if(k.months<18)return `<div class="warnbox blocked18"><div class="ic">👶</div><h2 style="margin-top:6px">${esc(k.name)} chưa cần học bằng màn hình</h2><p>Bé dưới 18 tháng học tiếng Anh tốt nhất qua giọng bố mẹ: hát, gọi tên đồ vật, đọc sách tranh.</p></div>`;
  const t=curTopic(),ts=topicStat(t),ws=W[t],week=enTopic(k);
  const myStories=ST.slice().sort((a,b)=>(b.ent===t)-(a.ent===t));
  return `<h2>Học tiếng Anh cùng ${esc(k.name)}</h2>
  <p class="small muted" style="margin-top:-4px">Xem video xong, cho con chơi 5 phút với từ của cùng chủ đề. Hình, chữ, truyện đều do app tự làm, giọng đọc là giọng máy, ghi âm của con chỉ lưu trên máy này.</p>
  <div class="stat"><div><b>⭐ ${L().stars}</b><span class="small muted">sao của con</span></div><div><b>${Object.values(L().w).filter(o=>level(o)===3).length}</b><span class="small muted">từ đã thuộc</span></div><div><b>${Object.values(L().st).filter(o=>o.read||o.dub).length}/${ST.length}</b><span class="small muted">truyện</span></div></div>
  <div class="lbl">Chủ đề ${week?`<span style="text-transform:none;font-weight:500">· tuần này: ${ENT[week]}</span>`:''}</div>
  <div class="chips">${Object.keys(ENT).filter(x=>W[x]).map(x=>{const s=topicStat(x);return `<button class="chip ${x===t?'on':''}" onclick="H.topic('${x}')">${ENT[x]}${s.done?` <span class="small">✅${s.done}</span>`:''}</button>`}).join('')}</div>
  <div class="card"><div class="row between"><b>${ENT[t]}</b><span class="small muted">${ts.done}/${ts.n} từ thuộc</span></div>
   <div class="bar" style="margin-top:8px"><i style="width:${ts.done/ts.n*100}%;background:var(--ok)"></i><i style="width:${(ts.going-ts.done)/ts.n*100}%;background:var(--sun)"></i></div>
   <div class="acts">
    <button class="act" onclick="H.cards('${t}')"><i>🃏</i><b>Thẻ từ</b><small>Xem hình, nghe từ và câu mẫu</small></button>
    <button class="act" onclick="H.quiz('${t}')"><i>🎯</i><b>Đố hình</b><small>App hỏi, con chạm đúng hình</small></button>
    <button class="act" onclick="H.sayGo('${t}')"><i>🗣️</i><b>Nói theo</b><small>Con nói, app ghi âm rồi phát lại</small></button>
    <button class="act" onclick="H.printCards('${t}')"><i>🖨️</i><b>In thẻ từ</b><small>In ra giấy, chơi cùng con</small></button>
   </div>
   <div class="lbl">Sổ từ của con <span style="text-transform:none;font-weight:500">· chạm để nghe</span></div>
   <div class="wgrid">${ws.map((w,i)=>{const o=L().w[wkey(t,w)],l=level(o);return `<div class="wc" onclick="H.preview('${t}',${i})"><span class="lv" title="${LVT[l]}">${LV[l]}</span><span class="e">${t==='chu'?w[0]:w[2]}</span><div class="w">${esc(w[0])}</div><div class="v">${esc(w[1])}</div>${o&&o.rec?`<button class="mine" onclick="event.stopPropagation();H.mine('${t}',${i})">▶ giọng con</button>`:''}</div>`}).join('')}</div>
   <p class="small muted" style="margin:10px 0 0">👀 đã gặp · 🌱 đang thuộc (chọn đúng hoặc nói được 2 lần) · ✅ thuộc (cả hai)</p>
  </div>
  <h2>📖 Truyện đọc cùng · 🎭 Lồng tiếng</h2>
  <div class="card">${myStories.map(s=>{const st=L().st[s.id]||{};return `<div class="story"><div class="cv" style="background:${s.pages[0].bg}">${s.cover}</div>
    <div style="min-width:0;flex:1"><div class="vt">${esc(s.t)}</div><div class="small muted">${esc(s.vi)} · ${ENT[s.ent]}${st.read?` · đã đọc ${st.read} lần`:''}</div>
    <div class="vact" style="flex-wrap:wrap"><button class="mini" onclick="H.read('${s.id}')">📖 Đọc</button><button class="mini" onclick="H.dub('${s.id}')">🎭 Lồng tiếng</button>${st.dub?`<button class="mini" style="color:var(--pri-d)" onclick="H.movie('${s.id}')">▶ Phim của con</button>`:''}<button class="mini" onclick="H.printStory('${s.id}')">🖨️ In</button></div></div></div>`}).join('')}</div>
  <div class="notice" style="margin-top:12px">💡 Cách dùng hay nhất: bố mẹ ngồi cạnh con, chỉ vào hình và nói theo cùng con. Mỗi ngày 1 trò, 5 phút là đủ. Lồng tiếng cần cho phép micro (trình duyệt sẽ hỏi lần đầu).</div>`}
function reportCard(){
  const m=L().w,all=Object.values(m),d=all.filter(o=>level(o)===3).length,g=all.filter(o=>level(o)===2).length;
  if(!all.length)return '';
  return `<div class="card"><b>🎒 Tiếng Anh của con</b><div class="stat" style="margin-top:10px"><div><b>${d}</b><span class="small muted">từ đã thuộc</span></div><div><b>${g}</b><span class="small muted">từ đang thuộc</span></div><div><b>⭐ ${L().stars}</b><span class="small muted">sao</span></div></div>
   <button class="mini" style="margin-top:10px" onclick="tab='hoc';render();scrollTo(0,0)">Mở sổ từ →</button></div>`}

window.H={model:el=>{A.model=!A.model;el.classList.toggle('on',A.model)},view:hocView,reportCard,topic:setTopic,preview,mine,cards:startCards,quiz:startQuiz,sayGo:startSay,read:startRead,dub:startDub,dubGo,play:dubPlay,movie,
  printCards,printStory,exit,go,sayCard,ask,pick,say:showSay,page,readPage,toggle,word};
})();
