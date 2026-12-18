
const DATA = window.__DATA__; DATA.w5k=(function(w){return (w.length&&Array.isArray(w[0])&&Array.isArray(w[0][0]))?[].concat.apply([],w):w;})(window.__W5K__||[]); DATA.chapters=(function(c){return (c.length&&Array.isArray(c[0]))?[].concat.apply([],c):c;})(window.__CH__||[]);
const LS = 'hollandi500.v2';
const LEVELS = DATA.levels;
const ALL = [];
DATA.chapters.forEach(c => c.words.forEach((w,i)=>ALL.push({id:c.id+':'+i, c:c.id, lvl:c.level, nl:w[0], ar:w[1], pr:w[2], em:w[3], ex:w[4]||'', exa:w[5]||''})));
const CHAPTER = {}; DATA.chapters.forEach(c=>CHAPTER[c.id]=c);
const LEVEL = {}; LEVELS.forEach(l=>LEVEL[l.code]=l);
const W5 = (DATA.w5k||[]).map((w,i)=>({i, id:'W5K:'+i, nl:w[0], ar:w[1], pr:w[2], em:w[3], ex:w[4], exa:w[5]}));
const lvlChapters = code => DATA.chapters.filter(c=>c.level===code);
const lvlGrammar = code => DATA.grammar.filter(g=>g.level===code);
const firstChapter = code => (lvlChapters(code)[0]||DATA.chapters[0]).id;
function curLevel(){ const c=(S.cur && LEVEL[S.cur]) ? S.cur : LEVELS[0].code; if(lvlOpen(c)) return c; const i=climbIdx(); return i<LEVELS.length ? LEVELS[i].code : c; }
const WORD = {}; ALL.forEach(w=>WORD[w.id]=w);

let S = load();
function load(){
  const base = {learned:{},quiz:{},last:{},seen:0,cur:'A1',name:'',cert:{},streak:{n:0,last:''}};
  try{
    const s = JSON.parse(localStorage.getItem(LS)||'{}');
    return Object.assign(base, s||{});
  }catch(e){ return base; }
}
function save(){ try{ localStorage.setItem(LS, JSON.stringify(S)); }catch(e){} }
function learnedCount(cid){ return ALL.filter(w=>w.c===cid && S.learned[w.id]).length }
function totalLearned(){ return Object.keys(S.learned).length }

const esc = s => String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._x); t._x=setTimeout(()=>t.classList.remove('show'),2200); }

/* ---------- speech ---------- */
const RATES={slow:0.7,normal:1.0,fast:1.2};
const RATE_NAMES={slow:'بطيء',normal:'عادي',fast:'سريع'};
let SPEED=(localStorage.getItem('hl_speed')||'slow');
if(!RATES[SPEED]) SPEED='slow';
function rateBase(){ return RATES[SPEED]||0.7 }
function setSpeed(k){
  if(!RATES[k]) k='slow';
  SPEED=k; localStorage.setItem('hl_speed',k);
  toast('سرعة الصوت: '+RATE_NAMES[k]);
  try{ render(); }catch(e){}
}
let webVoice=null, voicesReady=false, VOICE_LIST=[];
let VOICE_PREF=(localStorage.getItem('hl_voice')||'');
function androidBridge(){ return (window.AndroidTTS && window.AndroidTTS.speak) ? window.AndroidTTS : null; }
function collectVoices(){
  VOICE_LIST=[];
  const b=androidBridge();
  if(b && b.getDutchVoices){
    try{
      const arr=JSON.parse(b.getDutchVoices()||'[]');
      arr.forEach(function(v){ VOICE_LIST.push({name:v.name,label:v.label||v.name,src:'android'}); });
    }catch(e){}
  }
  if(window.speechSynthesis){
    const vs=speechSynthesis.getVoices()||[];
    voicesReady=vs.length>0;
    vs.filter(function(v){ return /^nl(-|_)/i.test(v.lang)||/dutch|nederlands/i.test(v.name); })
      .forEach(function(v){
        if(!VOICE_LIST.some(function(x){ return x.name===v.name; })) VOICE_LIST.push({name:v.name,label:v.name+' ('+v.lang+')',src:'web'});
      });
    webVoice=vs.find(function(v){ return /^nl(-|_)/i.test(v.lang); }) || vs.find(function(v){ return /dutch|nederlands/i.test(v.name); }) || null;
    if(VOICE_PREF){ const pick=vs.find(function(v){ return v.name===VOICE_PREF; }); if(pick) webVoice=pick; }
  }
  if(VOICE_PREF && b && b.setVoice){ try{ b.setVoice(VOICE_PREF); }catch(e){} }
  return VOICE_LIST;
}
if(window.speechSynthesis){ collectVoices(); speechSynthesis.onvoiceschanged=function(){ collectVoices(); try{ render(); }catch(e){} }; }
function setVoicePref(name){
  VOICE_PREF=name||'';
  if(VOICE_PREF) localStorage.setItem('hl_voice',VOICE_PREF); else localStorage.removeItem('hl_voice');
  const b=androidBridge();
  if(VOICE_PREF && b && b.setVoice){ try{ b.setVoice(VOICE_PREF); }catch(e){} }
  if(window.speechSynthesis){
    const vs=speechSynthesis.getVoices()||[];
    const pick=vs.find(function(v){ return v.name===VOICE_PREF; });
    if(pick) webVoice=pick;
  }
  toast(VOICE_PREF?'اتحفظ الصوت المختار':'رجعنا للصوت الافتراضي');
  try{ render(); }catch(e){}
}
function dutchVoiceOk(){
  const b=androidBridge();
  if(b && b.hasDutch){ try{ return !!b.hasDutch(); }catch(e){} }
  return !!webVoice || VOICE_LIST.length>0;
}
function voiceOptionsHtml(){
  const list=collectVoices();
  if(!list.length){
    return '<div style="font-size:12px;background:rgba(232,115,74,.14);border:1px solid rgba(232,115,74,.4);border-radius:12px;padding:10px;line-height:1.7">⚠️ مفيش حزمة صوت هولندي على الجهاز. ركّبها من: إعدادات أندرويد ← اللغة والإدخال ← إخراج النص إلى كلام ← محرك Google TTS ← تثبيت بيانات الصوت ← الهولندية (Nederlands).</div>';
  }
  let h='<select onchange="setVoicePref(this.value)" style="width:100%;padding:12px;border-radius:12px;background:#141b24;color:#fff;border:1px solid rgba(255,255,255,.14);font-family:inherit;font-size:13px">';
  h+='<option value="">افتراضي (أفضل صوت هولندي متاح)</option>';
  list.forEach(function(v){
    h+='<option value="'+esc(v.name)+'"'+(v.name===VOICE_PREF?' selected':'')+'>'+esc(v.label)+'</option>';
  });
  return h+'</select>';
}
/* ---- local neural audio (offline files) ---- */
let AUDIO_INDEX=null, audioEl=null, AU_DATA=null, AU_P=null;
function loadAudioIndex(){
  if(AUDIO_INDEX!==null) return;
  AUDIO_INDEX={};
  try{
    fetch('audio.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(j && typeof j==='object') AUDIO_INDEX=j;
      try{ if((location.hash||'').indexOf('#/level')===0) render(); }catch(e){}
    }).catch(function(){});
  }catch(e){}
}
loadAudioIndex();
function auLoad(){
  if(AU_DATA) return Promise.resolve(AU_DATA);
  if(AU_P) return AU_P;
  AU_P=fetch('audio_pack.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){ AU_DATA=j||{}; return AU_DATA; }).catch(function(){ AU_DATA={}; return AU_DATA; });
  return AU_P;
}
function auPlayKey(key){
  const b64 = AU_DATA && AU_DATA[key];
  if(!b64) return false;
  try{
    const bin=atob(b64); const arr=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    if(audioEl){ try{ audioEl.pause(); }catch(e){} }
    audioEl=new Audio(URL.createObjectURL(new Blob([arr],{type:'audio/ogg'})));
    const pr=audioEl.play();
    if(pr && pr.catch) pr.catch(function(){});
    return true;
  }catch(e){ return false; }
}
function playLocalAudio(text){
  if(!AUDIO_INDEX || !text) return false;
  const key=AUDIO_INDEX[text];
  if(!key) return false;
  if(AU_DATA) return auPlayKey(key);
  toast('بجيب الصوت…');
  auLoad().then(function(){ if(!auPlayKey(key)) toast('الصوت مش متاح للكلمة دي لسه — بنجهّز ملفات الصوت'); });
  return true;
}
function speakRate(text, factor){
  const rate = Math.max(0.4, Math.min(1.6, rateBase()*(factor||1)));
  const b = androidBridge();
  if(playLocalAudio(text)) return;
  if(('speechSynthesis' in window) && webVoice){
    try{
      speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(text);
      u.lang='nl-NL'; u.rate=rate; u.voice=webVoice;
      speechSynthesis.speak(u);
      return;
    }catch(e){}
  }
  if(b){
    try{ b.speak(text, rate); return; }catch(e){ try{ b.speak(text); return; }catch(e2){} }
  }
  toast('الصوت مش متاح للكلمة دي لسه — بنجهّز ملفات الصوت');
}
function speak(text){ speakRate(text, 1); }
function hasAudio(text){ if(!AUDIO_INDEX) return true; return !!(text && AUDIO_INDEX[text]); }

/* ---------- intensive course ---------- */
const COURSE_PLANS={
  '30':{days:30,levels:['A1'],title:'كورس مكثف · ٣٠ يوم',sub:'المستوى الأول كامل، ٣٠ يوم متواصلين'},
  '60':{days:60,levels:['A1','A2'],title:'كورس مكثف · ٦٠ يوم',sub:'المستويين الأول والتاني، خطوة كل يوم'}
};
function coursePlan(){ return (S.course && COURSE_PLANS[S.course.plan]) ? S.course.plan : null; }
function coursePool(plan){ return ALL.filter(w=>COURSE_PLANS[plan].levels.indexOf(w.lvl)>=0); }
function courseDays(plan){
  const ws=coursePool(plan), cfg=COURSE_PLANS[plan], per=Math.max(1,Math.ceil(ws.length/cfg.days)), out=[];
  for(let d=0; d<cfg.days; d++) out.push(ws.slice(d*per,(d+1)*per));
  return out;
}
function courseDoneDays(){ const c=S.course; if(!c) return 0; return Object.keys(c.done||{}).length; }
function courseToday(){
  const plan=coursePlan(); if(!plan) return 1;
  const cfg=COURSE_PLANS[plan], done=(S.course.done||{});
  for(let d=1; d<=cfg.days; d++) if(!done[d]) return d;
  return cfg.days;
}
function startCourse(plan){
  if(!S.course || S.course.plan!==plan) S.course={plan:plan, start:Date.now(), done:{}, score:{}};
  save(); go('#/course');
}
function viewCourse(){
  const plan=coursePlan();
  if(!plan){
    return `<a class="back" href="#/">‹ الرئيسية</a>
    <div class="crs-hero">
      <h2>الكورس المكثف</h2>
      <p>مسار يومي منفصل: كل يوم كلمات جديدة + استماع + كتابة + مراجعة، وتقدمك بيتحفظ لوحده.</p>
      <div class="planrow">
        <button class="planbtn" onclick="startCourse('30')">٣٠ يوم<small>${coursePool('30').length} كلمة · ${COURSE_PLANS['30'].levels.join(' + ')}</small></button>
        <button class="planbtn" onclick="startCourse('60')">٦٠ يوم<small>${coursePool('60').length} كلمة · ${COURSE_PLANS['60'].levels.join(' + ')}</small></button>
      </div>
    </div>`;
  }
  const cfg=COURSE_PLANS[plan], days=courseDays(plan), today=courseToday(), done=courseDoneDays();
  const pct=Math.round(done/cfg.days*100);
  const grid=days.map((list,i)=>{
    const d=i+1, isDone=(S.course.done||{})[d], isToday=d===today;
    return `<button class="day ${isDone?'done':''} ${isToday?'today':''}" onclick="go('#/course/day/${d}')">${d}<small>${isDone?'✓':list.length+' كلمة'}</small></button>`;
  }).join('');
  return `<a class="back" href="#/">‹ الرئيسية</a>
  <div class="crs-hero">
    <h2>${cfg.title}</h2>
    <p>${cfg.sub} · خلصت ${done} من ${cfg.days} يوم (${pct}%)</p>
    <div class="bar" style="margin-top:12px"><i style="width:${pct}%"></i></div>
    <div class="planrow">
      <button class="btn btn-p" style="flex:1" onclick="go('#/course/day/${today}')">${done? 'كمّل يوم '+today : 'ابدأ يوم ١'}</button>
      <button class="btn btn-g" onclick="if(confirm('تحب تبدأ خطة تانية؟ تقدمك في الخطة دي هيتصفر.')) startCourse('${plan==='30'?'60':'30'}')">${plan==='30'?'بدّل لـ٦٠ يوم':'بدّل لـ٣٠ يوم'}</button>
    </div>
  </div>
  <div class="sect"><h3>أيام الكورس</h3><span>${days.length} يوم</span></div>
  <div class="daygrid">${grid}</div>`;
}
let CS={day:1,step:0,list:[],i:0,ok:0,tot:0,ri:0};
let CSQ=null, CSRQ=null;
function viewCourseDay(day){
  const plan=coursePlan(); if(!plan) return viewCourse();
  const days=courseDays(plan), list=days[day-1];
  if(!list || !list.length) return '<p>اليوم مش موجود</p>';
  CS={day:day,step:0,list:list,i:0,ok:0,tot:0,ri:0,flip:false};
  CSQ=null; CSRQ=null;
  return `<a class="back" href="#/course">‹ الكورس</a>
  <div class="sect"><h3>يوم ${day}</h3><span>${list.length} كلمة جديدة</span></div>
  <div id="cstage"></div>`;
}
function csPaint(){
  const st=document.getElementById('cstage'); if(!st) return;
  const steps=['بطاقات اليوم','استماع','كتابة','مراجعة'];
  const bar=`<div class="stepbar">${steps.map((s,i)=>`<i class="${i<=CS.step?'on':''}"></i>`).join('')}</div>
    <p style="font-size:11.5px;color:var(--muted);margin:4px 0 12px">خطوة ${CS.step+1} من 4 · ${steps[CS.step]}</p>`;
  if(CS.step===0){
    const w=CS.list[CS.i];
    st.innerHTML=bar+`
      <div class="count">${CS.i+1} / ${CS.list.length}</div>
      <div class="card-stage"><div class="flip ${CS.flip?'back':''}" onclick="csFlip()">
        <div class="face"><div class="em">${w.em}</div><div class="nl">${esc(w.nl)}</div><div class="hint">اضغط تشوف المعنى والنطق</div></div>
        <div class="face two"><div class="ar">${esc(w.ar)}</div><div class="pr">${esc(w.pr)}</div>
          ${w.ex?`<div class="ex" style="max-width:320px"><div style="font-size:12.5px;font-weight:700">${esc(w.ex)}</div><div class="ar">${esc(w.exa||'')}</div></div>`:''}
          <div class="hint">${esc(w.nl)}</div></div>
      </div></div>
      <div class="cardbar">
        <button class="cbtn again" onclick="csPrev()">السابق</button>
        <button class="mini" style="width:48px;height:48px;font-size:18px" onclick="speak('${esc(w.nl).replace(/'/g,"\\'")}')">🔊</button>
        <button class="cbtn good" onclick="csNext()">${CS.i+1<CS.list.length?'التالي':'للاستماع'}</button>
      </div>`;
    return;
  }
  if(CS.step===1){ csPaintListen(bar); return; }
  if(CS.step===2){ csPaintWrite(bar); return; }
  csPaintReview(bar);
}
function csFlip(){ CS.flip=!CS.flip; csPaint(); }
function csPrev(){ if(CS.i>0){CS.i--;CS.flip=false;csPaint();} }
function csNext(){ if(CS.i+1<CS.list.length){CS.i++;CS.flip=false;csPaint();} else {CS.step=1;CS.i=0;CS.flip=false;csPaint();} }
function csPaintListen(bar){
  const st=document.getElementById('cstage');
  const w=CS.list[CS.i];
  if(!CSQ || CSQ.wid!==w.id){
    const others=shuffle(CS.list.filter(x=>x.id!==w.id)).slice(0,2).map(x=>x.ar);
    CSQ={wid:w.id, opts:shuffle([w.ar].concat(others))};
  }
  st.innerHTML=bar+`
    <div class="count">${CS.i+1} / ${CS.list.length} · اسمع واختار المعنى</div>
    <div class="qcard fade"><div class="em">🔊</div>
      <div class="nl">${esc(w.nl)}</div>
      <button class="btn btn-g" style="margin-top:10px" onclick="speak('${esc(w.nl).replace(/'/g,"\\'")}')">اسمع تاني</button></div>
    <div id="opts">${CSQ.opts.map((o,i)=>`<button class="opt" onclick="csListenPick(${i},'${esc(o).replace(/'/g,"\\'")}')">${esc(o)}</button>`).join('')}</div>`;
  speak(w.nl);
}
function csListenPick(i,val){
  const w=CS.list[CS.i];
  const ok = val===w.ar;
  if(ok) CS.ok++;
  CS.tot++;
  document.querySelectorAll('#opts .opt').forEach((b,bi)=>{ if(bi===i) b.style.borderColor = ok? 'rgba(76,140,106,.9)':'rgba(200,90,90,.9)'; });
  setTimeout(()=>{
    if(CS.i+1<CS.list.length){CS.i++;CSQ=null;csPaint();}
    else {CS.step=2;CS.i=0;csPaint();}
  }, ok?450:1100);
}
function csPaintWrite(bar){
  const st=document.getElementById('cstage');
  const w=CS.list[CS.i];
  st.innerHTML=bar+`
    <div class="count">${CS.i+1} / ${CS.list.length} · اكتب الكلمة بالهولندي</div>
    <div class="qcard fade"><div class="em">${w.em}</div>
      <div style="font-size:22px;font-weight:900;margin-top:6px">${esc(w.ar)}</div>
      <div class="q">${esc(w.pr)}</div></div>
    <input id="win" class="winput" placeholder="اكتب هنا..." autocomplete="off" spellcheck="false" dir="ltr">
    <div style="display:flex;gap:9px;margin-top:12px">
      <button class="btn btn-p" style="flex:1" onclick="csCheckWrite()">تحقق</button>
      <button class="mini" style="width:48px;height:48px;font-size:18px" onclick="speak('${esc(w.nl).replace(/'/g,"\\'")}')">🔊</button>
    </div>
    <div id="wfb" style="margin-top:10px;font-size:13px;min-height:20px"></div>`;
  const inp=document.getElementById('win');
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter') csCheckWrite(); });
  inp.focus();
}
function normNl(x){ return (x||'').toLowerCase().replace(/[.,!?;:'"]/g,'').replace(/\s+/g,' ').trim(); }
function csCheckWrite(){
  const w=CS.list[CS.i], inp=document.getElementById('win'), fb=document.getElementById('wfb');
  const a=normNl(inp.value), b=normNl(w.nl), b2=b.replace(/^(de|het|een)\s+/,'');
  const ok = a===b || a===b2;
  CS.tot++; if(ok) CS.ok++;
  inp.classList.remove('ok','bad'); inp.classList.add(ok?'ok':'bad');
  fb.innerHTML = ok ? '<span style="color:#8FD6A9">صح ✓</span>' : `<span style="color:#E09A9A">الصح: <b dir="ltr">${esc(w.nl)}</b></span>`;
  setTimeout(()=>{
    if(CS.i+1<CS.list.length){CS.i++;csPaint();}
    else {CS.step=3;CS.i=0;CS.ri=0;CSRQ=null;csPaint();}
  }, ok?500:1400);
}
function csReviewWords(){
  const plan=coursePlan(), days=courseDays(plan), prev=[];
  for(let d=0; d<CS.day-1; d++) prev.push.apply(prev, days[d]||[]);
  const pool = prev.length? prev : CS.list;
  return shuffle(pool.slice()).slice(0, Math.min(8, pool.length));
}
function csPaintReview(bar){
  const st=document.getElementById('cstage');
  if(!CS.rv) CS.rv=csReviewWords();
  if(CS.ri>=CS.rv.length) return csFinish();
  const w=CS.rv[CS.ri];
  if(!CSRQ || CSRQ.wid!==w.id){
    const others=shuffle(ALL.filter(x=>x.ar!==w.ar)).slice(0,3);
    CSRQ={wid:w.id, opts:shuffle([{t:w.ar,ok:true}].concat(others.map(o=>({t:o.ar,ok:false}))))};
  }
  st.innerHTML=bar+`
    <div class="count">مراجعة ${CS.ri+1} / ${CS.rv.length}</div>
    <div class="qcard fade"><div class="em">${w.em}</div>
      <div class="nl">${esc(w.nl)}</div>
      <div class="q">اختار المعنى الصح</div></div>
    <div id="opts">${CSRQ.opts.map((o,i)=>`<button class="opt" onclick="csRevPick(${i},${o.ok})">${esc(o.t)}</button>`).join('')}</div>`;
}
function csRevPick(i,ok){
  CS.tot++; if(ok) CS.ok++;
  document.querySelectorAll('#opts .opt').forEach((b,bi)=>{ if(bi===i) b.style.borderColor = ok? 'rgba(76,140,106,.9)':'rgba(200,90,90,.9)'; });
  setTimeout(()=>{ CS.ri++; CSRQ=null; csPaint(); }, ok?400:1000);
}
function csFinish(){
  const pct = CS.tot? Math.round(CS.ok/CS.tot*100) : 100;
  if(!S.course.done) S.course.done={};
  if(!S.course.score) S.course.score={};
  const first = !S.course.done[CS.day];
  S.course.done[CS.day]=Date.now();
  S.course.score[CS.day]=Math.max(S.course.score[CS.day]||0,pct);
  save();
  if(first && typeof updateStreak==='function') updateStreak();
  const st=document.getElementById('cstage');
  const plan=coursePlan(), cfg=COURSE_PLANS[plan], nextDay=Math.min(CS.day+1,cfg.days);
  st.innerHTML=`<div class="crs-done fade">
    <div class="big">🏅</div>
    <h2>خلصت يوم ${CS.day}</h2>
    <p>نتيجتك ${pct}% · ${CS.list.length} كلمة جديدة + مراجعة</p>
    <div style="display:flex;gap:9px;margin-top:16px;justify-content:center;flex-wrap:wrap">
      <button class="btn btn-p" onclick="go('#/course/day/${nextDay}')">يوم ${nextDay}</button>
      <button class="btn btn-g" onclick="go('#/course')">كل الأيام</button>
    </div></div>`;
  toast('تمام! يوم '+CS.day+' اتسجل ✓');
}

/* ---------- certificates ---------- */
function levelDone(code){
  const chs=lvlChapters(code); if(!chs.length) return false;
  return chs.every(c=>S.quiz[c.id] && (S.quiz[c.id].best||0)>=70);
}
function levelStats(code){
  const chs=lvlChapters(code);
  return {words:chs.reduce((a,c)=>a+c.words.length,0), chapters:chs.length,
          convs:chs.reduce((a,c)=>a+c.convs.length,0),
          quizDone:chs.filter(c=>S.quiz[c.id]&&(S.quiz[c.id].best||0)>=70).length};
}
function certSerial(code){
  const base=(S.name||'student')+'-'+code; let h=7;
  for(let i=0;i<base.length;i++) h=(h*31+base.charCodeAt(i))%99991;
  return 'HND-'+code+'-'+new Date().getFullYear()+'-'+String(h).padStart(5,'0');
}
function certData(code){
  if(!S.cert[code]){ S.cert[code]={s:certSerial(code), at:Date.now()}; save(); }
  return S.cert[code];
}
function setName(v){ S.name=(v||'').trim(); save(); }
function viewCerts(){
  const rows=LEVELS.map(l=>{
    const st=levelStats(l.code), done=levelDone(l.code);
    return `<div class="cert-row"><div class="em">${done?'🏅':'🔒'}</div>
      <div class="mid"><b>${l.title} · ${l.code}</b><span>${done?'مكتمل ✓ — تقدر تطبع شهادتك':st.quizDone+' من '+st.chapters+' اختبار ناجح · '+st.words+' كلمة'}</span></div>
      ${done?`<button class="go on" onclick="go('#/cert/${l.code}')">اطبع</button>`:`<button class="go" onclick="go('#/quiz/${firstChapter(l.code)}')">ابدأ</button>`}</div>`;
  }).join('');
  return `<a class="back" href="#/">‹ الرئيسية</a>
  <div class="sect"><h3>شهادات الإتمام</h3><span>لكل مستوى تخلصه</span></div>
  <p style="font-size:12px;color:var(--muted);margin:0 0 6px">الشهادة بتتفتح لما تخلص كل اختبارات المستوى بنتيجة ٧٠٪ أو أكتر.</p>
  <div class="cert-list">${rows}</div>`;
}
function viewCert(code){
  const l=LEVEL[code]; if(!l) return '<p>المستوى مش موجود</p>';
  if(!levelDone(code)) return `<a class="back" href="#/certs">‹ الشهادات</a>
    <div class="cert-row"><div class="em">🔒</div><div class="mid"><b>${l.title}</b><span>لسه محتاج تخلص كل اختبارات المستوى بنتيجة ٧٠٪</span></div></div>`;
  const st=levelStats(code), c=certData(code), d=new Date(c.at);
  const ar=d.toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});
  const nl=d.toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'});
  return `<a class="back no-print" href="#/certs">‹ الشهادات</a>
  <div class="cert-wrap">
    <div class="cert" id="certCard">
      <div class="seal">NL</div>
      <h1>شهادة إتمام</h1>
      <div class="nl-sub">Certificaat van afronding</div>
      <div class="app-name">تعلم الهولندية من الصفر · Nederlands leren vanaf nul</div>
      <div class="lead">تشهد هذه الشهادة أن</div>
      <div class="student" contenteditable="true" spellcheck="false" oninput="setName(this.textContent)">${esc(S.name||'اكتب اسمك هنا')}</div>
      <div class="done-line">أتم دراسة ${l.title} (${l.code})</div>
      <div class="stats"><span>${st.words} كلمة</span><span>${st.chapters} فصل</span><span>${st.convs} محادثة</span><span>${st.quizDone} اختبار ناجح</span></div>
      <div class="meta"><span>التاريخ: ${ar}</span><span>Datum: ${nl}</span></div>
      <div class="meta"><span class="serial">${c.s}</span><span>إعداد: الباشمهندس محمد المهدي</span></div>
      <div class="note">هذه شهادة إتمام غير رسمية وغير معتمدة، صادرة من تطبيق تعليمي ولا تمثل أي جهة أو مؤسسة.<br>
      Dit is geen officieel of geaccrediteerd certificaat. Het is een bewijs van afronding uit een leerapp en vertegenwoordigt geen instantie of instelling.</div>
    </div>
    <div class="cert-actions"><button class="btn btn-p" onclick="printCert()">اطبع أو احفظ PDF</button></div>
  </div>`;
}
function printCert(){ window.print(); }

/* ---------- climb: سلّم المستويات + امتحان المستوى ---------- */
const STEP_FUN = {
  A1:{nick:'«هالو… وبعدين؟»', joke:'بتقول هالو وبتبص حواليك مستني حد يكمّل'},
  A2:{nick:'«بقيت تفهم اللي بيقولوه»', joke:'تسمع «hoeveel kost het?» ومش بتتصرف'},
  B1:{nick:'«بتغلط وبتكمل»', joke:'بتعمل غلطة في نص الجملة وتكمّل… ودي أصعب حاجة'},
  B2:{nick:'«بتقول رأيك»', joke:'بتقول «volgens mij» بثقة ومحدش بيفهمك غلط'},
};
const TOP_STEP = {nick:'السطوح', joke:'كله واقف فوق بيشرب شاي والمنظر يستاهل'};
const DOODLES = [
  {e:'🐈', c:'القطة بتراقب تقدّمك'},
  {e:'☕', c:'قهوة الدرجة الجاية'},
  {e:'🐟', c:'السمكة مش مهتمة'},
  {e:'📦', c:'كرتونة أوهام'},
  {e:'🐸', c:'الضفدعة بتقول ribbit'},
  {e:'🪴', c:'النبتة بتشجّعك'},
];
const PART_AR = {listen:'استماع', write:'كتابة', speak:'كلام'};
const PART_EM = {listen:'ear', write:'pen', speak:'speak'};
const TIER_AR = {easy:'سهل', mid:'متوسط', hard:'صعب'};

function climbState(){
  if(!S.climb || typeof S.climb!=='object') S.climb={unlocked:['A1'], pass:{}, tries:{}};
  const c=S.climb;
  if(!Array.isArray(c.unlocked) || !c.unlocked.length) c.unlocked=['A1'];
  if(c.unlocked.indexOf('A1')<0) c.unlocked.unshift('A1');
  c.pass = c.pass||{}; c.tries = c.tries||{};
  // one rule: the only thing that opens a level is passing the previous level's test
  const u=['A1'];
  for(let i=1;i<LEVELS.length;i++){ if(c.pass[LEVELS[i-1].code]) u.push(LEVELS[i].code); }
  c.unlocked=u;
  return c;
}
function climbMigrate(){ climbState(); }
function lvlPassed(code){ return !!climbState().pass[code]; }
function lvlOpen(code){
  if(code==='TOP') return lvlPassed(LEVELS[LEVELS.length-1].code);
  return climbState().unlocked.indexOf(code)>=0;
}
function climbIdx(){
  for(let i=0;i<LEVELS.length;i++){ if(!lvlPassed(LEVELS[i].code)) return i; }
  return LEVELS.length;
}
function prevLockName(code){
  const i=LEVELS.findIndex(function(l){ return l.code===code; });
  return i>0 ? LEVELS[i-1].code : 'A1';
}
function unlockNext(code){
  const c=climbState();
  const i=LEVELS.findIndex(function(l){ return l.code===code; });
  const nxt=LEVELS[i+1];
  if(nxt && c.unlocked.indexOf(nxt.code)<0){ c.unlocked.push(nxt.code); return nxt.code; }
  return null;
}
function stepOf(code){ return STEP_FUN[code]||{nick:code,joke:''}; }
function stepIndex(code){
  const i=LEVELS.findIndex(function(l){ return l.code===code; });
  return i<0 ? 0 : i;
}

/* --- الشكل: السلّم --- */
function climbToon(){
  return `<svg class="toon" viewBox="0 0 60 74" aria-hidden="true">
    <ellipse cx="30" cy="68" rx="16" ry="4" fill="rgba(0,0,0,.45)"/>
    <rect x="21" y="41" width="18" height="21" rx="8" fill="#3E8FB0"/>
    <rect x="22" y="57" width="7" height="12" rx="3.5" fill="#22303F"/>
    <rect x="32" y="57" width="7" height="12" rx="3.5" fill="#22303F"/>
    <path d="M39 46l9-9" stroke="#F2C9A0" stroke-width="5" stroke-linecap="round"/>
    <circle cx="30" cy="30" r="13" fill="#F2C9A0"/>
    <path d="M17 27a13 13 0 0 1 26 0z" fill="#D9A441"/>
    <rect x="16.5" y="25" width="27" height="4" rx="2" fill="#F0C071"/>
    <circle cx="25.5" cy="31" r="1.7" fill="#22303F"/>
    <circle cx="34.5" cy="31" r="1.7" fill="#22303F"/>
    <path d="M26 36.5q4 3.2 8 0" stroke="#22303F" fill="none" stroke-width="1.7" stroke-linecap="round"/>
  </svg>`;
}
function climbStepHtml(code, i, state){
  const isTop = code==='TOP';
  const meta = isTop ? TOP_STEP : stepOf(code);
  const lv = isTop ? null : LEVEL[code];
  const d = DOODLES[i % DOODLES.length];
  const pass = !isTop ? climbState().pass[code] : null;
  const tries = !isTop ? (climbState().tries[code]||0) : 0;
  const title = isTop ? 'السطوح 🏆' : lv.title+' · '+code;
  const nick = isTop ? 'آخر درجة — والمنظر يستاهل' : meta.nick;
  let badge='', foot='';
  if(state==='now'){
    badge = `<span class="cbadge now">انت هنا</span>`;
    foot = isTop
      ? `<div class="cfoot"><span class="csub">وصلت لآخر درجة — مبروك يا بطل</span></div>`
      : `<p class="cjoke">${esc(meta.joke)}</p>
         <div class="cfoot"><span class="csub">${tries? 'جرّبت الامتحان '+tries+' مرة — محتاج ٧٠٪':'امتحان المستوى: استماع وكتابة وكلام'}</span>
         <button class="cbtn-p" onclick="go('#/level/${code}')">افتح الدرس</button></div>`;
  } else if(state==='done'){
    badge = `<span class="cbadge done">عدّيتها ✓</span>`;
    if(pass) foot = `<div class="cfoot"><span class="csub">نتيجتك ${pass.pct}٪ · تقدر تعيده في أي وقت</span><button class="cbtn-g" onclick="startTest('${code}')">عيد</button></div>`;
  } else if(state==='open'){
    badge = `<span class="cbadge open">مفتوح</span>`;
    foot = `<div class="cfoot"><span class="csub">الدرجة دي مفتوحة ليك — امتحنها وقت ما تحب</span>
      <button class="cbtn-g" onclick="go('#/level/${code}')">افتح الدرس</button></div>`;
  } else {
    badge = `<span class="cbadge lock">${ico('lock',10)} مقفول</span>`;
  }
  const tap = state==='locked' ? ` onclick="lockedNudge('${code}')"` : '';
  return `<div class="stair ${state}" style="--i:${i};--lc:${isTop?'#D9A441':(lv.color||'#D9A441')}"${tap}>
    <span class="doodle" title="${esc(d.c)}">${d.e}</span>
    <div class="tread">
      ${state==='now'?`<div class="me">${climbToon()}<span class="bub">${isTop?'وصلت!':'أنا هنا'}</span></div>`:''}
      <div class="ctop">
        <div class="ccode">${isTop?'🏆':code}</div>
        <div class="cmeta"><b>${esc(title)}</b><span class="nick">${esc(nick)}</span></div>
        ${badge}
      </div>
      ${foot}
    </div>
  </div>`;
}
function viewClimb(){
  climbMigrate();
  const idx = climbIdx();
  const allDone = idx>=LEVELS.length;
  const rows=[];
  const curCode = allDone ? null : LEVELS[idx].code;
  rows.push(climbStepHtml('TOP', LEVELS.length, allDone?'now':'locked'));
  for(let i=LEVELS.length-1;i>=0;i--){
    const code=LEVELS[i].code;
    const st = lvlPassed(code) ? 'done' : (code===curCode ? 'now' : (lvlOpen(code) ? 'open' : 'locked'));
    rows.push(climbStepHtml(code, i, st));
  }
  const cur = allDone ? null : LEVELS[idx];
  const passedN = LEVELS.filter(function(l){ return lvlPassed(l.code); }).length;
  const head = allDone
    ? `<h2>وصلت للسطوح 🏆</h2><p>خلصت الأربع مستويات. الصعود اللي بعده: تكلّم مع هولندي حقيقي وابقى فاكر إنك بدأت بـ«هالو».</p>`
    : `<h2>انت واقف في <b>${cur.code}</b> · الدرجة ${idx+1} من ${LEVELS.length+1}</h2>
       <p>${passedN? `عدّيت ${passedN} ${passedN===1?'مستوى':'مستويات'}، وفاضل ${LEVELS.length-passedN}.` : 'لسه في أول درجة — ودي أحلى درجة، كله جديد.'}
       الدرجة اللي فوق بتتفتح لما تعدّي امتحان اللي انت فيها.</p>`;
  return `<section class="climbhead fade">
    <div class="chead-row"><span class="pill">سلّمك</span><span class="pill ghost">${passedN} من ${LEVELS.length} مستويات</span></div>
    ${head}
    <div class="cmeter">${LEVELS.map(function(l,i){
      const cls = lvlPassed(l.code)?'done':(i===idx?'now':'lock');
      return `<i class="${cls}" title="${l.code}"></i>`;
    }).join('')}</div>
    ${allDone?'':`<button class="btn btn-p" style="margin-top:14px;width:100%" onclick="go('#/level/${cur.code}')">افتح درس ${cur.code}</button>`}
  </section>
  <div class="stairs">${rows.join('')}</div>
  <p class="climbnote">الامتحان ١٦ سؤال: ٦ استماع، ٦ كتابة، ٤ كلام — والأسئلة بتصعب واحدة واحدة. لازم ٧٠٪ في الاستماع والكتابة، وتسمّع صوتك في جزء الكلام.</p>`;
}
function lockedNudge(code){
  const prev = code==='TOP' ? LEVELS[LEVELS.length-1].code : prevLockName(code);
  toast(`${code==='TOP'?'السطوح':code} مقفول — عدّي امتحان ${prev} الأول`);
  try{ speak('Nog niet. Eerst de toets.'); }catch(e){}
}
function viewLocked(code){
  const lv = LEVEL[code]||{title:code};
  return `<div class="lockedbox fade">
    <div class="em">${ico('lock',38)}</div>
    <h2>${code} لسه مقفول</h2>
    <p>عدّي امتحان <b>${prevLockName(code)}</b> الأول. ولو جبت أقل من ٧٠٪ مش نهاية العالم — تعيده تاني، والمستوى بيفضل مستنيك.</p>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:16px">
      <button class="btn btn-p" onclick="go('#/climb')">شوف سلّمك</button>
      <button class="btn btn-g" onclick="go('#/')">الرئيسية</button>
    </div>
  </div>`;
}

/* --- شاشة المستوى: الدرس ثم البطاقات ثم الأسئلة --- */
function lvStepBar(n){
  const steps=['الدرس','الكلمات','الأسئلة'];
  return `<div class="stepbar">${steps.map(function(x,i){ return `<i class="${i<=n?'on':''}"></i>`; }).join('')}</div>
    <p style="font-size:11.5px;color:var(--muted);margin:4px 0 10px">خطوة ${n+1} من 3 · ${steps[n]}</p>`;
}
function viewLevel(code, sub, idx){
  const lv = LEVEL[code];
  if(!lv) return '<p>المستوى مش موجود</p>';
  if(!lvlOpen(code)) return viewLocked(code);
  const words = lvlWordsOf(code);
  if(sub==='cards') return viewLevelCards(code, words, +idx||0);
  const gs = lvlGrammar(code);
  const chs = lvlChapters(code);
  return `<a class="back" href="#/climb">‹ سلّمك</a>
  <section class="climbhead fade">
    <div class="chead-row"><span class="pill">${lv.code}</span><span class="pill ghost">${words.length} كلمة</span><span class="pill ghost">${gs.length} صفحات قواعد</span></div>
    <h2>درس ${esc(lv.title)} · ${esc(lv.sub||'')}</h2>
    <p>الكلمات بالصورة والنطق، وبعدها القواعد، وبعدها الأسئلة: استماع وكتابة وكلام. لازم ٧٠٪ في الاستماع والكتابة، وتسمّع صوتك في جزء الكلام.</p>
    ${lvStepBar(0)}
    <button class="btn btn-p" style="margin-top:6px;width:100%" onclick="go('#/level/${code}/cards/0')">يلا الكلمات (${words.length})</button>
  </section>
  ${gs.length?`<div class="sect" style="margin-top:16px"><h3>قواعد ${code}</h3><span>${gs.length} صفحات</span></div>
  <div class="stagger">${gs.map(function(g){ return `<a class="conv" href="#/gram/${g.id}"><div class="e">${g.emoji}</div><div style="flex:1"><div style="font-weight:800;font-size:14px">${g.id}. ${esc(g.title)}</div><div style="font-size:11.5px;color:var(--muted)">${g.rules.length} نقطة · أمثلة</div></div><div style="color:var(--muted)">›</div></a>`; }).join('')}</div>`:''}
  ${chs.length?`<div class="sect" style="margin-top:16px"><h3>فصول المستوى</h3><span>${chs.length} فصول</span></div>
  <div class="stagger">${chs.map(function(c){ return `<a class="conv" href="#/chapter/${c.id}"><div class="e">${c.emoji||'📘'}</div><div style="flex:1"><div style="font-weight:800;font-size:14px">${esc(c.title||c.id)}</div><div style="font-size:11.5px;color:var(--muted)">${(c.words||[]).length} كلمة</div></div><div style="color:var(--muted)">›</div></a>`; }).join('')}</div>`:''}`;
}
function viewLevelCards(code, words, i){
  if(!words.length) return '<p>مفيش كلمات في المستوى ده.</p>';
  i = Math.max(0, Math.min(words.length-1, i));
  const w = words[i];
  const last = i===words.length-1;
  S.learned[w.id]=1; save();
  const say = esc(w.nl).replace(/'/g,"\\'");
  const nextAct = last ? "startTest('"+code+"')" : "go('#/level/"+code+"/cards/"+(i+1)+"')";
  const chap = CHAPTER[w.c];
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
    <a class="back" href="#/level/${code}">‹ الدرس</a>
    <button class="cbtn-g" style="padding:7px 12px;font-size:12px" onclick="startTest('${code}')">الأسئلة ←</button>
  </div>
  ${lvStepBar(1)}
  <div class="count" dir="ltr">${i+1} / ${words.length}</div>
  ${(chap&&chap.title)?`<p style="font-size:11.5px;color:var(--muted);text-align:center;margin:-6px 0 8px">${esc(chap.title)}</p>`:''}
  <div class="card-stage"><div class="flip"><div class="face">
    <div class="em">${w.em||'🟡'}</div>
    <div class="nl">${esc(w.nl)}</div>
    <div class="pr">${esc(w.pr||'')}</div>
    <div class="ar">${esc(w.ar)}</div>
    <div class="hint">اضغط 🔊 تسمع النطق</div>
  </div></div></div>
  <div class="cardbar">
    <button class="cbtn again" onclick="go('#/level/${code}/cards/${Math.max(0,i-1)}')">السابق</button>
    <button class="mini" style="width:48px;height:48px;font-size:18px" onclick="speak('${say}')"${hasAudio(w.nl)?'':' title="الصوت لسه مش متسجل للكلمة دي" style="width:48px;height:48px;font-size:18px;opacity:.45"'}>${hasAudio(w.nl)?'🔊':'🔇'}</button>
    <button class="cbtn good" onclick="${nextAct}">${last?'يلا الأسئلة':'التالي'}</button>
  </div>
  <p class="climbnote">${hasAudio(w.nl)?'الكلمة بتتحسب في تقدمك أول ما تشوفها.':'مفيش صوت مسجّل للكلمة دي لسه — الصوت بيوصل بالتدريج.'}</p>`;
}

/* --- امتحان المستوى --- */
let TQ = null;
let REC = {stream:null, rec:null, chunks:[], urls:{}, busy:false};

function lvlWordsOf(code){ return ALL.filter(function(w){ return w.lvl===code; }); }
function uniqPush(arr, t){ if(t && arr.indexOf(t)<0) arr.push(t); return arr; }
function opts4(correct, pool, keyFn){
  const out=[{t:correct, ok:true}];
  const seen=[correct];
  const src=shuffle(pool.slice());
  for(let i=0;i<src.length && out.length<4;i++){
    const t=keyFn(src[i]);
    if(!t || seen.indexOf(t)>=0) continue;
    seen.push(t); out.push({t:t, ok:false});
  }
  return shuffle(out);
}
function buildTest(code){
  const pool = lvlWordsOf(code);
  const withEx = pool.filter(function(w){ return w.ex && w.exa && w.ex.length>10; });
  const easy = shuffle(pool.filter(function(w){ return !w.ex && w.nl.length<=7; }).slice());
  const mid = shuffle(pool.filter(function(w){ return !w.ex && w.nl.length>7; }).slice());
  const hard = shuffle(withEx.slice());
  const take = function(list,n,fallback){ const out=list.splice(0,n); while(out.length<n && fallback.length) out.push(fallback.splice(0,1)[0]); return out; };
  const easyF=easy.slice(), midF=mid.slice(), hardF=hard.slice();
  const listen=[], write=[], speak=[];
  take(easy.slice(),2,easyF).forEach(function(w){
    listen.push({part:'listen',tier:'easy',spoken:w.nl,opts:opts4(w.ar,pool,function(x){return x.ar;}),w:w});
    write.push({part:'write',tier:'easy',prompt:w.ar,answer:w.nl,hint:w.nl.split('').map(function(ch,i){ return i<2?ch:(ch===' '?' ':'_'); }).join(' '),w:w});
  });
  take(mid.slice(),2,midF).forEach(function(w){
    listen.push({part:'listen',tier:'mid',spoken:w.nl,opts:opts4(w.ar,pool,function(x){return x.ar;}),w:w});
    write.push({part:'write',tier:'mid',prompt:w.ar,answer:w.nl,hint:'',w:w});
  });
  take(hard.slice(),2,hardF).forEach(function(w){
    listen.push({part:'listen',tier:'hard',spoken:w.ex,opts:opts4(w.exa,pool,function(x){return x.exa;}),w:w});
    write.push({part:'write',tier:'hard',prompt:w.exa,answer:w.ex,hint:'اكتب الجملة الهولندية كاملة',w:w});
  });
  const sp = [];
  take(easy.slice(0,4),2,easyF).forEach(function(w){ sp.push({text:w.nl,ar:w.ar,tier:'easy',w:w}); });
  take(mid.slice(0,3),1,midF).forEach(function(w){ sp.push({text:w.nl,ar:w.ar,tier:'mid',w:w}); });
  take(hard.slice(0,3),1,hardF).forEach(function(w){ sp.push({text:w.ex,ar:w.exa,tier:'hard',w:w}); });
  sp.forEach(function(it){ it.part='speak'; speak.push(it); });
  return {code:code, listen:listen, write:write, speak:speak, part:'listen', i:0, right:0, wrong:0, locked:false, spoken:{}, micOff:false, lastOk:null, lastAnswer:''};
}
function startTest(code){
  if(!lvlOpen(code)){ lockedNudge(code); return; }
  TQ = buildTest(code);
  REC={stream:null, rec:null, chunks:[], urls:{}, busy:false};
  go('#/climb/test/'+code);
  if(parts()[0]==='climb' && parts()[1]==='test') paintTest();
}
function testItems(){ return TQ ? TQ[TQ.part] : []; }
function testTotal(){ return TQ.listen.length + TQ.write.length; }
function nextPart(){
  if(TQ.part==='listen'){ TQ.part='write'; TQ.i=0; TQ.locked=false; paintTest(); }
  else if(TQ.part==='write'){ TQ.part='speak'; TQ.i=0; TQ.locked=false; paintTest(); }
  else testFinish();
}
function viewClimbTest(code){
  if(!lvlOpen(code)) return viewLocked(code);
  if(!TQ || TQ.code!==code){
    TQ = buildTest(code);
    REC={stream:null, rec:null, chunks:[], urls:{}, busy:false};
  }
  setTimeout(paintTest, 0);
  return `<a class="back" href="#/climb">‹ سلّمك</a><div id="tstage"></div>`;
}
function testHead(){
  const items=testItems();
  const partIdx={listen:0,write:1,speak:2}[TQ.part];
  const dots=[0,1,2].map(function(k){
    const st = k<partIdx?'done':(k===partIdx?'now':'');
    return `<i class="${st}"></i>`;
  }).join('');
  const prog = items.length? `<span>${TQ.i+1} من ${items.length}</span>` : '';
  return `<div class="thead">
      <div class="tpart">${ico(PART_EM[TQ.part],16)} <b>${PART_AR[TQ.part]}</b> ${prog}</div>
      <div class="tdots">${dots}</div>
    </div>`;
}
function paintTest(){
  const st=document.getElementById('tstage'); if(!st||!TQ) return;
  const items=testItems();
  if(TQ.part!=='speak' && TQ.i>=items.length){ nextPart(); return; }
  if(TQ.part==='listen') return tPaintListen(st);
  if(TQ.part==='write') return tPaintWrite(st);
  return paintSpeak(st);
}
function tPaintListen(st){
  const it=testItems()[TQ.i]; if(!it){ nextPart(); return; }
  st.innerHTML = testHead() + `
    <div class="qcard fade">
      <div class="tem">${ico('ear',34)}</div>
      <div class="q">${it.tier==='hard'?'اسمع الجملة واختار معناها':'اسمع الكلمة واختار معناها'}</div>
      <button class="bigspk" onclick="speakTest()">🔊 اسمع تاني</button>
      <div class="tierchip ${it.tier}">${TIER_AR[it.tier]}</div>
    </div>
    <div id="opts">${it.opts.map(function(o,i){
      return `<button class="opt" data-i="${i}" onclick="tAns(${i})"><span>${esc(o.t)}</span></button>`;
    }).join('')}</div>
    <div class="tfoot">المجموع: ${TQ.right} صح · ${TQ.wrong} غلط</div>`;
  if(!TQ.locked && dutchVoiceOk()) setTimeout(function(){ if(TQ && TQ.part==='listen') speakTest(); }, 220);
}
function speakTest(){
  const it=testItems()[TQ.i]; if(!it) return;
  try{ speak(it.spoken); }catch(e){}
}
function tAns(i){
  if(!TQ || TQ.locked) return;
  TQ.locked=true;
  const it=testItems()[TQ.i];
  const btns=document.querySelectorAll('.opt');
  const ok=it.opts[i] && it.opts[i].ok;
  btns.forEach(function(b,j){ if(it.opts[j].ok) b.classList.add('correct'); });
  if(!ok && btns[i]) btns[i].classList.add('wrong');
  if(ok) TQ.right++; else TQ.wrong++;
  setTimeout(function(){
    TQ.locked=false; TQ.i++;
    if(TQ.i>=testItems().length) nextPart(); else paintTest();
  }, ok?650:1100);
}
function normAns(x){
  return (x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[.,!?;:'"«»]/g,'').replace(/\s+/g,' ').trim();
}
function tPaintWrite(st){
  const it=testItems()[TQ.i]; if(!it){ nextPart(); return; }
  st.innerHTML = testHead() + `
    <div class="qcard fade">
      <div class="tem">${it.w.em||ico('pen',30)}</div>
      <div class="ar" style="font-size:19px;font-weight:800;margin-top:6px">${esc(it.prompt)}</div>
      <div class="q">${it.tier==='hard'?'اكتب الجملة بالهولندي':'اكتب الكلمة بالهولندي'}</div>
      ${it.hint?`<div class="hintbox nl">${esc(it.hint)}</div>`:''}
      <div class="tierchip ${it.tier}">${TIER_AR[it.tier]}</div>
    </div>
    <input class="winput nl" id="tinput" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"
      placeholder="typ hier…" onkeydown="if(event.key==='Enter')wSubmit()" ${TQ.locked?'disabled':''}>
    <div id="wfb" class="wfb"></div>
    <button class="btn btn-p" style="width:100%;margin-top:10px" onclick="wSubmit()" ${TQ.locked?'disabled':''}>تحقق</button>
    <div class="tfoot">المجموع: ${TQ.right} صح · ${TQ.wrong} غلط</div>`;
  const el=document.getElementById('tinput');
  if(el && !TQ.locked) setTimeout(function(){ try{ el.focus(); }catch(e){} }, 120);
}
function wSubmit(){
  if(!TQ || TQ.locked) return;
  const it=testItems()[TQ.i]; if(!it) return;
  const el=document.getElementById('tinput');
  const val=el? el.value : '';
  if(!val.trim()){ toast('اكتب حاجة الأول 🙂'); return; }
  TQ.locked=true;
  const ok = normAns(val)===normAns(it.answer);
  if(ok) TQ.right++; else TQ.wrong++;
  const fb=document.getElementById('wfb');
  if(fb) fb.innerHTML = ok
    ? `<div class="fbok">صح ✓ <span class="nl">${esc(it.answer)}</span></div>`
    : `<div class="fbbad">مش هي… الصح: <span class="nl">${esc(it.answer)}</span></div>`;
  if(ok) try{ speak(it.answer); }catch(e){}
  setTimeout(function(){
    TQ.locked=false; TQ.i++;
    if(TQ.i>=testItems().length) nextPart(); else paintTest();
  }, ok?800:1700);
}
function recSupported(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
function recToggle(){
  if(!TQ) return;
  if(REC.rec && REC.rec.state==='recording'){ try{ REC.rec.stop(); }catch(e){} return; }
  if(!recSupported()){ TQ.micOff=true; paintTest(); return; }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    REC.stream=stream; REC.chunks=[];
    const m=new MediaRecorder(stream);
    REC.rec=m;
    m.ondataavailable=function(e){ if(e.data && e.data.size) REC.chunks.push(e.data); };
    m.onstop=function(){
      const blob=new Blob(REC.chunks,{type:(REC.chunks[0]&&REC.chunks[0].type)||'audio/webm'});
      if(REC.urls[TQ.i]){ try{ URL.revokeObjectURL(REC.urls[TQ.i]); }catch(e){} }
      REC.urls[TQ.i]=URL.createObjectURL(blob);
      try{ stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
      REC.rec=null; REC.stream=null;
      TQ.spoken[TQ.i]='rec';
      paintTest();
    };
    m.start();
    paintTest();
  }).catch(function(){
    TQ.micOff=true; REC.rec=null; REC.stream=null;
    toast('مش قادر أوصل للمايك — اسمع النموذج وقولها بصوت عالي');
    paintTest();
  });
}
function markSaid(){ if(!TQ) return; TQ.spoken[TQ.i]='tick'; paintTest(); }
function speakNext(){ if(!TQ) return; TQ.i++; if(TQ.i>=testItems().length) nextPart(); else paintTest(); }
function paintSpeak(st){
  const items=testItems();
  if(TQ.i>=items.length){ nextPart(); return; }
  const it=items[TQ.i];
  const done=TQ.spoken[TQ.i];
  const url=REC.urls[TQ.i];
  const recording=!!(REC.rec && REC.rec.state==='recording');
  st.innerHTML = testHead() + `
    <div class="qcard fade">
      <div class="tem">${ico('speak',34)}</div>
      <div class="q">${it.tier==='hard'?'قول الجملة دي':'قول الكلمة دي'}</div>
      <div class="nl" style="font-size:${it.text.length>18?'19':'28'}px;font-weight:900;margin-top:8px;line-height:1.5">${esc(it.text)}</div>
      <div class="ar" style="font-size:12.5px;color:var(--muted);margin-top:4px">${esc(it.ar||'')}</div>
      <button class="bigspk" onclick="speakTest()">🔊 اسمع النموذج</button>
      <div class="tierchip ${it.tier}">${TIER_AR[it.tier]}</div>
    </div>
    <div class="recbox ${done?'ok':''}">
      <button class="recbtn ${recording?'on':''}" onclick="recToggle()">${recording?'⏹ وقّف التسجيل':'🎙 سجّل صوتك'}</button>
      <div class="rechint">${TQ.micOff
        ? 'المايك مش متاح على الجهاز ده — اسمع النموذج وقولها بصوت عالي، وبعدين دوس «قلتها»'
        : (done?'تمام — اسمع نفسك وقارن بالنموذج':'دوس سجّل، قول الكلمة، وبعدين اسمع نفسك')}</div>
      ${url?`<audio class="recaudio" controls src="${url}"></audio>`:''}
      <div class="recacts">
        ${done?`<span class="recdone">✓ ${done==='rec'?'اتسجلت':'قلتها'}</span>`:''}
        <button class="btn btn-g" onclick="markSaid()">قلتها بصوت عالي</button>
      </div>
    </div>
    <div class="tfoot">تكلّمت في ${Object.keys(TQ.spoken).length} من ${items.length} — مش بنحسب نطقك آلي، انت اللي بتحكم</div>
    <button class="btn btn-p" style="width:100%;margin-top:10px" onclick="speakNext()">${TQ.i+1>=items.length?'خلّص الامتحان':'التالي'}</button>`;
}
function testFinish(){
  const total = testTotal() || 12;
  const pct = Math.round(TQ.right/total*100);
  const speakN = Object.keys(TQ.spoken).length;
  const need = Math.max(0, Math.ceil(total*0.7)-TQ.right);
  const speakLeft = TQ.speak.length-speakN;
  const pass = pct>=70 && speakN>=TQ.speak.length;
  const c=climbState();
  c.tries[TQ.code]=(c.tries[TQ.code]||0)+1;
  if(pass){
    const prev=c.pass[TQ.code];
    c.pass[TQ.code]={pct:Math.max(pct, prev?prev.pct:0), at:Date.now()};
    const i=LEVELS.findIndex(function(l){ return l.code===TQ.code; });
    if(LEVELS[i+1]) S.cur=LEVELS[i+1].code;
  }
  c.lastTry={code:TQ.code, pct:pct, right:TQ.right, total:total, speakN:speakN, need:need, speakLeft:speakLeft, pass:pass, at:Date.now()};
  save();
  TQ=null;
  go('#/climb/result/'+c.lastTry.code);
}
function viewClimbResult(code){
  climbMigrate();
  const c=climbState();
  const lt=c.lastTry||{};
  const idx=climbIdx();
  const curCode = idx<LEVELS.length ? LEVELS[idx].code : null;
  const rows=[];
  rows.push(climbStepHtml('TOP', LEVELS.length, idx>=LEVELS.length?'now':'locked'));
  for(let i=LEVELS.length-1;i>=0;i--){
    const cd=LEVELS[i].code;
    const st = lvlPassed(cd) ? 'done' : (cd===curCode ? 'now' : (lvlOpen(cd) ? 'open' : 'locked'));
    rows.push(climbStepHtml(cd, i, st));
  }
  const won = !!lt.pass;
  const nextCode = LEVELS[LEVELS.findIndex(function(l){ return l.code===code; })+1];
  const head = won
    ? `<div class="rmom win">
         <div class="rbig">${ico('award',40)}</div>
         <h2>عدّيت ${code}!</h2>
         <p>${nextCode? 'طلعت درجة — <b>'+nextCode.code+'</b> بقت مفتوحة ومستنياك. اللي فوقها لسه مقفول.' : 'وصلت لآخر درجة في السلّم.'}</p>
         <div class="rscore" dir="ltr">${lt.right||0} / ${lt.total||12}</div>
       </div>`
    : `<div class="rmom lose">
         <div class="rbig">${ico('fire',38)}</div>
         <h2>لسه على درجة ${code}</h2>
         <p>${(lt.need||0)>0
            ? 'محتاج ٧٠٪ في الاستماع والكتابة — ناقصك '+lt.need+' إجابة صح.'
            : 'الاستماع والكتابة تمام — محتاج تسمّع صوتك في '+lt.speakLeft+' حاجة كلام كمان.'}</p>
         <div class="rscore" dir="ltr">${lt.right||0} / ${lt.total||12}</div>
       </div>`;
  return `<div class="rwrap fade">
    ${head}
    <div class="racts">
      ${won
        ? `<button class="btn btn-p" style="flex:1" onclick="go('#/climb')">يلا نكمّل</button>`
        : `<button class="btn btn-p" style="flex:1" onclick="startTest('${code}')">عيد الامتحان</button>
           <button class="btn btn-o" onclick="go('#/climb')">السلّم</button>`}
    </div>
    <div class="stairs climbmotion">${rows.join('')}</div>
  </div>`;
}
function routeLevel(p){
  const k=p[0];
  if(k==='chapter'||k==='cards'||k==='quiz'||k==='listen'||k==='write'||k==='conv'){
    const c=CHAPTER[p[1]]; return c? c.level : null;
  }
  if(k==='convs'||k==='grammar'||k==='ads'||k==='ad') return p[1]||curLevel();
  if(k==='gram'){ const g=(DATA.grammar||[]).filter(function(x){ return x.id===p[1]; })[0]; return g? g.level : null; }
  return null;
}

/* ---------- router ---------- */
function go(h){ location.hash = h; }
window.addEventListener('hashchange', render);
function parts(){ return (location.hash||'#/').replace(/^#\/?/,'').split('/').filter(Boolean); }
function render(){
  const p = parts(), app = document.getElementById('app');
  window.scrollTo({top:0});
  let navOn='home';
  if(p[0]==='climb'||p[0]==='level') navOn='climb';
  const lk = routeLevel(p);
  if(lk && !lvlOpen(lk)){ app.innerHTML = viewLocked(lk); renderNav(navOn); return; }
  if(p[0]==='chapter'||p[0]==='cards'||p[0]==='quiz') navOn='home';
  else if(p[0]==='search') navOn='search';
  else if(p[0]==='convs'||p[0]==='conv') navOn='convs';
  else if(p[0]==='grammar'||p[0]==='gram') navOn='grammar';
  else if(p[0]==='about') navOn='about';
  else if(p[0]==='certs'||p[0]==='cert'||p[0]==='course') navOn='home';
  else if(p[0]==='ads'||p[0]==='ad'||p[0]==='listen'||p[0]==='write') navOn='home';
  else if(p[0]==='w5k'||p[0]==='w5kcards') navOn='home';
  if(!p.length) app.innerHTML = viewHome();
  else if(p[0]==='chapter') app.innerHTML = viewChapter(p[1]);
  else if(p[0]==='cards') app.innerHTML = viewCards(p[1]);
  else if(p[0]==='quiz') app.innerHTML = viewQuiz(p[1]);
  else if(p[0]==='level') app.innerHTML = viewLevel(p[1], p[2], p[3]);
  else if(p[0]==='search') app.innerHTML = viewSearch();
  else if(p[0]==='convs') app.innerHTML = viewConvs(p[1]||curLevel());
  else if(p[0]==='conv') app.innerHTML = viewConv(p[1], +p[2]);
  else if(p[0]==='grammar') app.innerHTML = viewGrammar(p[1]||curLevel());
  else if(p[0]==='gram') app.innerHTML = viewGram(p[1]);
  else if(p[0]==='listen') app.innerHTML = viewListen(p[1]);
  else if(p[0]==='write') app.innerHTML = viewWrite(p[1]);
  else if(p[0]==='ads') app.innerHTML = viewAds(p[1]||curLevel());
  else if(p[0]==='ad') app.innerHTML = viewAd(p[1]||curLevel(), +p[2]);
  else if(p[0]==='w5k') app.innerHTML = viewW5k(p[1]||'');
  else if(p[0]==='w5kcards') app.innerHTML = viewW5kCards();
  else if(p[0]==='course') app.innerHTML = (p[1]==='day') ? viewCourseDay(+p[2]) : viewCourse();
  else if(p[0]==='certs') app.innerHTML = viewCerts();
  else if(p[0]==='cert') app.innerHTML = viewCert(p[1]||curLevel());
  else if(p[0]==='climb') app.innerHTML = (p[1]==='test') ? viewClimbTest(p[2]||curLevel())
    : (p[1]==='result' ? viewClimbResult(p[2]||curLevel()) : viewClimb());
  else if(p[0]==='about') app.innerHTML = viewAbout();
  else app.innerHTML = viewHome();
  renderNav(navOn);
  if(p[0]==='cards') initCards(p[1]);
  if(p[0]==='quiz') initQuiz(p[1]);
  if(p[0]==='listen') initListen(p[1]);
  if(p[0]==='write') initWrite(p[1]);
  if(p[0]==='w5k') initW5k();
  if(p[0]==='w5kcards') initW5kCards();
  if(p[0]==='ads') ADL = adsOf(p[1]||curLevel());
  if(p[0]==='ad') ADL = adsOf(p[1]||curLevel());
  if(p[0]==='search') initSearch();
  if(p[0]==='course' && p[1]==='day') csPaint();
  window.__view = p[0]||'home';
}
function renderNav(on){
  const L=curLevel();
  const items=[['home','#/','home','الرئيسية'],['climb','#/climb','stairs','سلّمك'],['search','#/search','search','بحث'],['convs','#/convs/'+L,'chat','محادثات'],['grammar','#/grammar/'+L,'book','قواعد'],['about','#/about','user','عنّا']];
  document.getElementById('nav').innerHTML = items.map(([k,h,e,t])=>`<a href="${h}" class="${on===k?'on':''}"><span class="i">${ico(e,20)}</span><span>${t}</span></a>`).join('');
}

/* ---------- home ---------- */
function levelPct(code){
  const chs=lvlChapters(code); const tot=chs.reduce((a,c)=>a+c.words.length,0);
  const done=chs.reduce((a,c)=>a+learnedCount(c.id),0);
  return {tot, done, pct: tot? Math.round(done/tot*100):0};
}
function viewHome(){
  const L=curLevel(), lv=LEVEL[L];
  const st=levelPct(L), tot=totalLearned(), pctAll=Math.round(tot/2000*100);
  const lastId = (S.last.c && CHAPTER[S.last.c] && CHAPTER[S.last.c].level===L) ? S.last.c : firstChapter(L);
  const lc = CHAPTER[lastId];
  const dash = 2*Math.PI*40, off = dash*(1-st.pct/100);
  const w = ALL[((new Date().getDate()+new Date().getMonth()*30)*7)%ALL.length];
  const chs = lvlChapters(L);
  const cIdx=climbIdx(), cPassed=LEVELS.filter(function(x){ return lvlPassed(x.code); }).length;
  const curCode = cIdx<LEVELS.length ? LEVELS[cIdx].code : LEVELS[LEVELS.length-1].code;
  const climbStrip = `<a class="climbstrip" href="#/climb">
    <span class="cstrip-toon">${climbToon()}</span>
    <div class="cstrip-mid">
      <b>${cIdx>=LEVELS.length?'وصلت للسطوح 🏆':'سلّمك: انت في '+curCode}</b>
      <span>${cIdx>=LEVELS.length?'كل المستويات عدّت':'الدرجة اللي فوق مقفولة لحد ما تعدّي امتحان '+curCode}</span>
      <div class="cstrip-steps">${LEVELS.map(function(l,i){ return `<i class="${lvlPassed(l.code)?'done':(i===cIdx?'now':'')}"></i>`; }).join('')}</div>
    </div><span class="go-ico">‹</span></a>`;
  return `
  ${climbStrip}
  <div class="lvlrow">${LEVELS.map(l=>`<button class="lvlbtn ${l.code===L?'on':''} ${lvlOpen(l.code)?'':'locked'}" style="--lc:${l.color}" onclick="setLevel('${l.code}')">
      <b>${l.code}</b><span>${l.title.replace('المستوى ','')}</span></button>`).join('')}</div>
  <section class="hero fade">
    <div class="hero-top">
      <div class="ring"><svg width="92" height="92" viewBox="0 0 92 92">
        <circle cx="46" cy="46" r="40" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="8"/>
        <circle cx="46" cy="46" r="40" fill="none" stroke="#F2A15E" stroke-width="8" stroke-linecap="round"
          stroke-dasharray="${dash}" stroke-dashoffset="${off}"/></svg>
        <div class="val"><div><b>${st.done}</b><span>من ${st.tot}</span></div></div>
      </div>
      <div>
        <h2>${lv.title} · ${L}</h2>
        <p>${st.done? `حفظت ${st.done} كلمة في المستوى ده (${st.pct}%)` : `${chs.length} فصل · ${st.tot} كلمة · محادثات وقواعد`}</p>
      </div>
    </div>
    <div class="cta">
      <button class="btn btn-p" onclick="go('#/cards/${lastId}')">▶ بطاقات ${esc(lc.name)}</button>
      <button class="btn btn-g" onclick="go('#/quiz/${lastId}')">اختبار سريع</button>
      ${levelDone(L)?`<button class="btn btn-g" onclick="go('#/cert/${L}')">🏅 اطبع شهادتك</button>`:''}
    </div>
    <div class="credit">إعداد: <b>الباشمهندس محمد المهدي</b> · ${tot} كلمة محفوظة من ${ALL.length}</div>
  </section>

  <div class="tiles stagger">
    <a class="tile" href="#/cards/${lastId}"><span class="e">${ico('cards',21)}</span><span class="t">بطاقات</span></a>
    <a class="tile" href="#/quiz/${lastId}"><span class="e">${ico('check',21)}</span><span class="t">اختبار</span></a>
    <a class="tile" href="#/listen/${lastId}"><span class="e">${ico('ear',21)}</span><span class="t">استماع</span></a>
    <a class="tile" href="#/write/${lastId}"><span class="e">${ico('pen',21)}</span><span class="t">كتابة</span></a>
    <a class="tile" href="#/search"><span class="e">${ico('search',21)}</span><span class="t">بحث</span></a>
    <a class="tile" href="#/convs/${L}"><span class="e">${ico('chat',21)}</span><span class="t">محادثات</span></a>
    <a class="tile" href="#/grammar/${L}"><span class="e">${ico('compass',21)}</span><span class="t">قواعد</span></a>
    <a class="tile" href="#/ads/${L}"><span class="e">${ico('tv',21)}</span><span class="t">إعلانات</span></a>
    <a class="tile" href="#/certs"><span class="e">${ico('award',21)}</span><span class="t">شهاداتي</span></a>
    <a class="tile" href="#/course"><span class="e">${ico('fire',21)}</span><span class="t">الكورس المكثف</span></a>
  </div>

  <div class="sect"><h3>كلمة النهاردة</h3><span>اسمعها مرة، وكررها 3 مرات</span></div>
  <div class="w fade">
    <div class="em">${w.em}</div>
    <div class="mid"><div class="nl">${esc(w.nl)}</div><div class="ar">${esc(w.ar)}</div><div class="pr">${esc(w.pr)} · ${w.lvl}</div></div>
    <div class="act"><button class="mini" onclick="speak('${esc(w.nl).replace(/'/g,"\\'")}')">🔊</button></div>
  </div>

  <a class="w5kcard" href="#/w5k">
    <div class="w5kin">
      <div class="w5kem">${ico('book',22)}</div>
      <div style="flex:1">
        <div class="w5kt">5000 كلمة شائعة</div>
        <div class="w5ks">${W5.length} كلمة دلوقتي · كل كلمة بجملة مثال ونطق</div>
        <div class="bar" style="margin-top:8px;background:rgba(255,255,255,.25)"><i style="width:${W5.length?Math.round(W5.filter(w=>S.learned[w.id]).length/W5.length*100):0}%;background:#fff"></i></div>
      </div>
      <div class="w5kgo">›</div>
    </div>
  </a>

  <div class="sect"><h3>فصول ${L}</h3><span>${chs.length} فصل</span></div>
  <div class="chapters stagger">
    ${chs.map(c=>{
      const l=learnedCount(c.id), p=Math.round(l/c.words.length*100);
      return `<a class="ch" href="#/chapter/${c.id}" style="--ac:${c.color}">
        <div class="top"><div class="e">${c.emoji}</div><h4>${c.num}. ${esc(c.name)}</h4></div>
        <div class="n">${c.words.length} كلمة · ${l} محفوظة</div>
        <div class="bar"><i style="width:${p}%"></i></div>
      </a>`}).join('')}
  </div>`;
}
function setLevel(code){ if(!lvlOpen(code)){ lockedNudge(code); return; } S.cur=code; save(); render(); window.scrollTo({top:0}); }

/* ---------- chapter ---------- */
function viewChapter(id){
  const c = CHAPTER[id]; if(!c) return `<p>الفصل مش موجود</p>`;
  const l = learnedCount(id), p = Math.round(l/c.words.length*100);
  return `
  <a class="back" href="#/">‹ الرئيسية</a>
  <section class="chhead fade" style="--ac:${c.color}">
    <div class="e">${c.emoji}</div>
    <h2>الفصل ${c.num}: ${esc(c.name)}</h2>
    <p>${c.level} · ${c.words.length} كلمة · حفظت ${l} (${p}%)</p>
    <div class="row">
      <button class="btn" onclick="go('#/cards/${id}')">🗂️ بطاقات</button>
      <button class="btn" onclick="go('#/quiz/${id}')">✅ اختبار</button>
      <button class="btn" onclick="go('#/listen/${id}')">🎧 استماع</button>
      <button class="btn" onclick="go('#/write/${id}')">✍️ كتابة</button>
      <button class="btn" onclick="go('#/conv/${id}/0')">💬 المحادثة</button>
    </div>
  </section>
  <div class="sect"><h3>الكلمات</h3><span>اضغط 🔊 تسمع النطق</span></div>
  <div class="list stagger">
    ${c.words.map((w,i)=>{
      const wid=id+':'+i, on=S.learned[wid];
      return `<div class="w">
        <div class="em">${w[3]}</div>
        <div class="mid"><div class="nl">${esc(w[0])}</div><div class="ar">${esc(w[1])}</div><div class="pr">${esc(w[2])}</div>${w[4]?`<div class="ex-line"><span class="nl">${esc(w[4])}</span><div>${esc(w[5]||'')}</div></div>`:''}</div>
        <div class="act">
          <button class="mini" onclick="speak('${esc(w[0]).replace(/'/g,"\\'")}')">🔊</button>
          <button class="mini ${on?'on':''}" onclick="toggleLearn('${wid}',this)">${on?'✓':'＋'}</button>
        </div>
      </div>`}).join('')}
  </div>`;
}
function toggleLearn(wid, el){
  if(S.learned[wid]) delete S.learned[wid]; else S.learned[wid]=Date.now();
  save();
  el.classList.toggle('on'); el.textContent = S.learned[wid]?'✓':'＋';
}

/* ---------- flashcards ---------- */
let CARD = {list:[], i:0, flipped:false};
function initCards(id){
  const c = CHAPTER[id]; if(!c) return;
  S.last.c = id; save();
  CARD = {list:c.words.map((w,i)=>({wid:id+':'+i, w})), i:0, flipped:false, id};
  paintCard();
}
function paintCard(){
  const stage = document.getElementById('stage'); if(!stage) return;
  const it = CARD.list[CARD.i]; if(!it) return;
  const w = it.w, on = S.learned[it.wid];
  stage.innerHTML = `
    <div class="count">${CARD.i+1} / ${CARD.list.length} · ${esc(CHAPTER[CARD.id].name)}</div>
    <div class="card-stage">
      <div class="flip ${CARD.flipped?'back':''}" onclick="flipCard()">
        <div class="face">
          <div class="em">${w[3]}</div>
          <div class="nl">${esc(w[0])}</div>
          <div class="hint">اضغط الكارت تشوف المعنى والنطق</div>
        </div>
        <div class="face two">
          <div class="ar">${esc(w[1])}</div>
          <div class="pr">${esc(w[2])}</div>
          <div class="nl" style="font-size:18px;opacity:.6">${esc(w[0])}</div>
          ${w[4]?`<div class="ex" style="max-width:330px;text-align:center"><div style="font-size:12.5px;font-weight:700">${esc(w[4])}</div><div class="ar">${esc(w[5]||'')}</div></div>`:''}
          <div class="hint">${on?'محفوظة ✓':'لسه مش محفوظة'}</div>
        </div>
      </div>
    </div>
    <div class="cardbar">
      <button class="cbtn again" onclick="markCard(false)">لسه</button>
      <button class="mini" style="width:48px;height:48px;font-size:18px" onclick="speak('${esc(w[0]).replace(/'/g,"\\'")}')">🔊</button>
      <button class="cbtn good" onclick="markCard(true)">حفظتها ✓</button>
    </div>
    <div style="text-align:center;margin-top:6px">
      <button class="btn btn-o" onclick="shuffleCards()">🔀 ترتيب عشوائي</button>
      <button class="btn btn-o" onclick="go('#/quiz/${CARD.id}')">✅ اختبر نفسك</button>
    </div>`;
}
function flipCard(){ CARD.flipped=!CARD.flipped; paintCard(); }
function markCard(ok){
  const it = CARD.list[CARD.i];
  if(ok){ S.learned[it.wid]=Date.now(); save(); }
  if(CARD.i < CARD.list.length-1){ CARD.i++; CARD.flipped=false; paintCard(); }
  else {
    const l = learnedCount(CARD.id);
    document.getElementById('stage').innerHTML = `
      <div class="score fade"><div style="font-size:44px">🎉</div>
      <h3 style="margin:8px 0">خلصت بطاقات ${esc(CHAPTER[CARD.id].name)}</h3>
      <p style="color:var(--muted);font-size:13px">حفظت ${l} من ${CHAPTER[CARD.id].words.length} كلمة في الفصل</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap">
        <button class="btn btn-p" onclick="go('#/quiz/${CARD.id}')">اختبر نفسك</button>
        <button class="btn btn-o" onclick="initCards('${CARD.id}')">أعد البطاقات</button>
        <button class="btn btn-o" onclick="go('#/chapter/${CARD.id}')">رجوع للفصل</button>
      </div></div>`;
  }
}
function shuffleCards(){
  for(let i=CARD.list.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [CARD.list[i],CARD.list[j]]=[CARD.list[j],CARD.list[i]]; }
  CARD.i=0; CARD.flipped=false; paintCard(); toast('اتخلطت ✅');
}
function viewCards(id){
  const c=CHAPTER[id]; if(!c) return '<p>الفصل مش موجود</p>';
  return `<a class="back" href="#/chapter/${id}">‹ ${esc(c.name)}</a><div id="stage"></div>`;
}

/* ---------- quiz ---------- */
let Q = {qs:[], i:0, right:0, locked:false};
function initQuiz(id){
  const c = CHAPTER[id]; if(!c) return;
  S.last.c = id; save();
  const pool = c.words.map((w,i)=>({wid:id+':'+i, w}));
  const others = ALL.filter(w=>w.c!==id);
  const pick = shuffle(pool.slice()).slice(0, Math.min(6, pool.length));
  Q = {id, i:0, right:0, locked:false, qs: pick.map((it,idx)=>{
    const toArabic = idx%2===0;
    const distract = shuffle(others.filter(o=>o.ar!==it.w[1] && o.nl!==it.w[0]).slice()).slice(0,3);
    const opts = shuffle([{t:toArabic?it.w[1]:it.w[0], ok:true, pr:it.w[2], nl:it.w[0]}, ...distract.map(d=>({t:toArabic?d.ar:d.nl, ok:false, pr:d.pr, nl:d.nl}))]);
    return {it, toArabic, opts};
  })};
  paintQuiz();
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function paintQuiz(){
  const st = document.getElementById('stage'); if(!st) return;
  if(Q.i>=Q.qs.length) return paintScore();
  const q = Q.qs[Q.i], w = q.it.w;
  st.innerHTML = `
    <div class="qhead"><span>سؤال ${Q.i+1} من ${Q.qs.length}</span><span>صح: ${Q.right}</span></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${Q.i/Q.qs.length*100}%;background:${CHAPTER[Q.id].color}"></i></div>
    <div class="qcard fade">
      <div class="em">${w[3]}</div>
      <div class="${q.toArabic?'nl':''}" style="font-size:${q.toArabic?'26px':'22px'};font-weight:900;margin-top:6px">${esc(q.toArabic?w[0]:w[1])}</div>
      <div class="q">${q.toArabic?'اختر المعنى الصحيح':'اختر الكلمة الهولندية الصحيحة'}</div>
    </div>
    <div id="opts">
      ${q.opts.map((o,i)=>`<button class="opt" data-i="${i}" onclick="answer(${i})"><span class="${q.toArabic?'':'nl'}">${esc(o.t)}</span></button>`).join('')}
    </div>`;
}
function answer(i){
  if(Q.locked) return; Q.locked=true;
  const q = Q.qs[Q.i], btns = document.querySelectorAll('.opt');
  const ok = q.opts[i].ok;
  btns.forEach((b,j)=>{ if(q.opts[j].ok) b.classList.add('correct'); });
  if(!ok) btns[i].classList.add('wrong');
  if(ok){ Q.right++; speak(q.it.w[0]); }
  setTimeout(()=>{ Q.i++; Q.locked=false; paintQuiz(); }, ok?700:1200);
}
function paintScore(){
  const c = CHAPTER[Q.id], pct = Math.round(Q.right/Q.qs.length*100);
  const prev = S.quiz[Q.id]||{best:0};
  const best = Math.max(prev.best||0, pct);
  S.quiz[Q.id] = {best, last:pct, at:Date.now()}; save();
  const msg = pct===100?'ممتاز! كله صح 🎉' : pct>=70?'حلو جداً، كمّل كده 💪' : pct>=40?'كويس، راجع الفصل تاني':'متزعلش، البطاقات هتساعدك';
  document.getElementById('stage').innerHTML = `
    <div class="score fade">
      <div style="font-size:40px">${pct===100?'🏆':pct>=70?'🎯':'📚'}</div>
      <div class="big">${Q.right} / ${Q.qs.length}</div>
      <p style="margin:4px 0 0;color:var(--muted);font-size:13px">${msg}</p>
      <p style="font-size:12px;color:var(--muted)">أفضل نتيجة في ${esc(c.name)}: ${best}%</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap">
        <button class="btn btn-p" onclick="initQuiz('${Q.id}')">اختبار تاني</button>
        <button class="btn btn-o" onclick="go('#/cards/${Q.id}')">راجع بالبطاقات</button>
        <button class="btn btn-o" onclick="go('#/chapter/${Q.id}')">الفصل</button>
      </div>
    </div>`;
}
function viewQuiz(id){
  const c=CHAPTER[id]; if(!c) return '<p>الفصل مش موجود</p>';
  return `<a class="back" href="#/chapter/${id}">‹ ${esc(c.name)}</a><div id="stage"></div>`;
}

/* ---------- search ---------- */
function viewSearch(){
  return `
  <div class="sect" style="margin-top:16px"><h3>بحث</h3><span>500 كلمة</span></div>
  <input class="search" id="q" placeholder="اكتب بالهولندي أو بالعربي… مثال: huis أو بيت" autocomplete="off">
  <div id="res" style="margin-top:14px"></div>`;
}
function initSearch(){
  const el = document.getElementById('q');
  const paint = ()=>{
    const q = (el.value||'').trim().toLowerCase();
    const box = document.getElementById('res');
    if(!q){ box.innerHTML = `<p style="color:var(--muted);font-size:13px">اكتب أي حاجة، أو دوس على الفصل من الرئيسية.</p>`; return; }
    const hits = ALL.filter(w=>w.nl.toLowerCase().includes(q)||w.ar.includes(q)||w.pr.includes(q)).slice(0,60);
    box.innerHTML = hits.length? `<p style="color:var(--muted);font-size:12px;margin:0 0 8px">${hits.length} نتيجة</p>` + hits.map(w=>{
      const on=S.learned[w.id];
      return `<div class="w"><div class="em">${w.em}</div>
        <div class="mid"><div class="nl">${esc(w.nl)}</div><div class="ar">${esc(w.ar)}</div><div class="pr">${esc(w.pr)} · ${w.lvl} · الفصل ${CHAPTER[w.c].num}</div>${w.ex?`<div class="ex-line"><span class="nl">${esc(w.ex)}</span><div>${esc(w.exa||'')}</div></div>`:''}</div>
        <div class="act"><button class="mini" onclick="speak('${esc(w.nl).replace(/'/g,"\\'")}')">🔊</button>
        <button class="mini ${on?'on':''}" onclick="toggleLearn('${w.id}',this)">${on?'✓':'＋'}</button></div></div>`;
    }).join('') : `<p style="color:var(--muted);font-size:13px">مفيش نتايج للكلمة دي.</p>`;
  };
  el.addEventListener('input', paint); paint(); el.focus();
}

/* ---------- conversations ---------- */
function viewConvs(lvl){
  const rows = [];
  lvlChapters(lvl).forEach(c=>c.convs.forEach((cv,ci)=>rows.push({c,cv,ci})));
  return `<div class="sect" style="margin-top:16px"><h3>محادثات ${lvl}</h3><span>${rows.length} محادثة جاهزة</span></div>
  <div class="stagger">${rows.map(r=>`<a class="conv" href="#/conv/${r.c.id}/${r.ci}">
    <div class="e">${r.c.emoji}</div>
    <div style="flex:1"><div style="font-weight:800;font-size:14px">${esc(r.cv.title)}</div>
    <div style="font-size:11.5px;color:var(--muted)">الفصل ${r.c.num}: ${esc(r.c.name)} · ${r.cv.lines.length} سطر</div></div>
    <div style="color:var(--muted)">›</div></a>`).join('')}</div>`;
}
function viewConv(cid, idx){
  const c = CHAPTER[cid]; const cv = c && c.convs[idx]; if(!cv) return '<p>المحادثة مش موجودة</p>';
  return `<a class="back" href="#/convs/${c.level}">‹ كل المحادثات</a>
  <section class="chhead fade" style="--ac:${c.color}">
    <div class="e">💬</div><h2>${esc(cv.title)}</h2><p>${c.level} · الفصل ${c.num}: ${esc(c.name)}</p>
    <div class="row"><button class="btn" onclick="playConv(${cid},${idx})">▶ اسمع المحادثة</button></div>
  </section>
  <div class="list">${cv.lines.map((l,i)=>`<div class="line">
    <div class="nl"><button class="sp" onclick="speak('${esc(l[0]).replace(/'/g,"\\'")}')">🔊</button><span>${esc(l[0])}</span></div>
    <div class="ar">${esc(l[1])}</div></div>`).join('')}</div>`;
}
function playConv(cid, idx){
  const c = CHAPTER[cid], cv = c.convs[idx];
  if(window.AndroidTTS && window.AndroidTTS.speak){
    cv.lines.forEach((l,i)=>setTimeout(()=>{ try{ window.AndroidTTS.speak(l[0]); }catch(e){} }, i*2600));
    return;
  }
  if(!('speechSynthesis' in window)){ toast('الصوت مش مدعوم'); return; }
  speechSynthesis.cancel();
  cv.lines.forEach(l=>{
    const u=new SpeechSynthesisUtterance(l[0]); u.lang='nl-NL'; u.rate=Math.max(0.4,Math.min(1.6,rateBase())); if(typeof webVoice!=='undefined'&&webVoice)u.voice=webVoice; speechSynthesis.speak(u);
  });
}

/* ---------- grammar ---------- */
function viewGrammar(lvl){
  const gs=lvlGrammar(lvl);
  return `<div class="sect" style="margin-top:16px"><h3>قواعد ${lvl}</h3><span>${gs.length} صفحات</span></div>
  <div class="stagger">${gs.map(g=>`<a class="conv" href="#/gram/${g.id}">
    <div class="e">${g.emoji}</div><div style="flex:1"><div style="font-weight:800;font-size:14px">${g.id}. ${esc(g.title)}</div>
    <div style="font-size:11.5px;color:var(--muted)">${g.rules.length} نقطة · أمثلة</div></div><div style="color:var(--muted)">›</div></a>`).join('')}</div>`;
}
function viewGram(id){
  const g = DATA.grammar.find(x=>x.id===id); if(!g) return '<p>مش موجود</p>';
  return `<a class="back" href="#/grammar/${g.level}">‹ القواعد</a>
  <section class="chhead fade" style="--ac:#3E8FB0"><div class="e">${g.emoji}</div><h2>${esc(g.title)}</h2><p>${g.level} · صفحة ${g.num} من ${lvlGrammar(g.level).length}</p></section>
  <div class="gram" style="margin-top:14px"><p style="margin:0 0 6px;font-size:13.5px;color:var(--ink-2)">${esc(g.intro)}</p></div>
  <div class="gram">${g.rules.map(r=>`<div class="r"><b>${esc(r[0])}</b>${esc(r[1])}</div>`).join('')}</div>
  <div class="gram"><h4>أمثلة</h4>${g.examples.map(e=>`<div class="ex"><div class="nl" style="font-weight:800;font-size:14px">${esc(e[0])}</div><div class="ar">${esc(e[1])}</div></div>`).join('')}</div>`;
}

/* ---------- about ---------- */
function viewAbout(){
  const tot=totalLearned();
  return `<section class="about fade" style="margin-top:18px">
    <div class="seal">N</div>
    <h2 style="font-size:20px">تعلم الهولندية من الصفر</h2>
    <p style="color:var(--muted);font-size:13px;margin:6px 0 14px">تطبيق لتعلم الهولندي بالمستويات (A1 حتى B2): كلمات بالنطق العربي والمعنى المصري والصورة، بطاقات، استماع، كتابة، محادثات وقواعد.</p>
    <div style="border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:14px 0;margin:14px 0">
      <div style="font-size:12px;color:var(--muted)">إعداد</div>
      <div style="font-size:19px;font-weight:900;margin-top:2px">الباشمهندس محمد المهدي</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:center">
      <div><div style="font-size:22px;font-weight:900">${tot}</div><div style="font-size:11px;color:var(--muted)">كلمة حفظتها</div></div>
      <div><div style="font-size:22px;font-weight:900">${Math.round(tot/5)}%</div><div style="font-size:11px;color:var(--muted)">من الكتاب</div></div>
    </div>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap">
      <button class="btn btn-o" onclick="speak('Hallo, ik leer Nederlands.')">🔊 جرّب الصوت</button>
      <button class="btn btn-o" onclick="resetAll()">🧹 تصفير التقدم</button>
    </div>
    <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px">
      <div style="font-size:13px;font-weight:800;margin-bottom:8px">🔉 سرعة الصوت</div>
      <div style="display:flex;gap:8px">
        <button class="btn ${SPEED==='slow'?'btn-p':'btn-o'}" style="flex:1" onclick="setSpeed('slow')">🐢 بطيء</button>
        <button class="btn ${SPEED==='normal'?'btn-p':'btn-o'}" style="flex:1" onclick="setSpeed('normal')">🚶 عادي</button>
        <button class="btn ${SPEED==='fast'?'btn-p':'btn-o'}" style="flex:1" onclick="setSpeed('fast')">🐇 سريع</button>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">الافتراضي «بطيء» عشان تنطق كل كلمة بوضوح.</div>
      <div style="font-size:13px;font-weight:800;margin:16px 0 8px">🗣️ صوت النطق</div>
      ${voiceOptionsHtml()}
    </div>
    <div style="text-align:right;border-top:1px solid var(--line);padding-top:14px;margin-top:16px">
      <div style="font-size:13px;font-weight:800;margin-bottom:6px">📺 إعلان التطبيق (بالهولندي)</div>
      <button class="btn btn-o" style="width:100%;margin-bottom:10px" onclick="playAppAd()">▶ اسمع الإعلان</button>
      <div id="appad"></div>
    </div>
    <p style="font-size:10.5px;color:var(--muted);margin-top:18px">الإصدار 1.3.1 · 2026 · التطبيق شغال أوفلاين بعد أول تحميل</p>
  </section>`;
}
function playAppAd(){
  const a=DATA.appad; if(!a) return;
  chime('start');
  speakSeq(a.lines.map(l=>l[0]), 1);
  setTimeout(()=>chime('end'), 600 + a.lines.length*3000);
  const box=document.getElementById('appad');
  if(box) box.innerHTML=a.lines.map(l=>`<div class="line" style="margin-top:8px"><div class="nl">${esc(l[0])}</div><div class="ar">${esc(l[1])}</div></div>`).join('');
}
function resetAll(){
  if(!confirm('هتمسح كل التقدم والنتايج. متأكد؟')) return;
  S = {learned:{},quiz:{},last:{},seen:0,cur:curLevel()}; save(); render(); toast('اتصفّر ✅');
}


/* ---------- shared: rate + sequence ---------- */
function speakSeq(lines, factor){
  const local = AUDIO_INDEX && lines.every(function(l){ return AUDIO_INDEX[l]; });
  if(local){
    let t=0;
    lines.forEach(function(l){
      setTimeout(function(){ speakRate(l, factor); }, t);
      t += Math.max(1600, l.length*95) + 250;
    });
    return;
  }
  if(window.AndroidTTS && window.AndroidTTS.speak){
    let t=0;
    lines.forEach(l=>{ const d=Math.max(1500, l.length*95); setTimeout(()=>{ try{ speakRate(l, factor); }catch(e){} }, t); t+=d+300; });
    return;
  }
  if(!('speechSynthesis' in window)){ toast('الصوت مش مدعوم'); return; }
  speechSynthesis.cancel();
  const r=Math.max(0.4,Math.min(1.6,rateBase()*(factor||1)));
  lines.forEach(l=>{ const u=new SpeechSynthesisUtterance(l); u.lang='nl-NL'; u.rate=r; if(typeof webVoice!=='undefined'&&webVoice)u.voice=webVoice; speechSynthesis.speak(u); });
}
function chime(kind){
  try{
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    const ctx=window.__ac||(window.__ac=new AC());
    const notes = kind==='end' ? [523,659,784] : [784,659,523];
    notes.forEach((f,i)=>{
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type='triangle'; o.frequency.value=f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime+i*0.12);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime+i*0.12+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+i*0.12+0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime+i*0.12); o.stop(ctx.currentTime+i*0.12+0.25);
    });
  }catch(e){}
}

/* ---------- listening ---------- */
let LQ={id:null,i:0,right:0,items:[],locked:false};
function initListen(key){
  const c=CHAPTER[key]; if(!c) return;
  S.last.c=key; save();
  const pool=c.words.map((w,i)=>({wid:key+':'+i,w}));
  const ws=shuffle(pool.slice()).slice(0,Math.min(4,pool.length));
  const lines=[]; c.convs.forEach(cv=>cv.lines.forEach(l=>lines.push(l)));
  const picked=shuffle(lines.slice()).slice(0,Math.min(4,lines.length));
  const allLines=[]; DATA.chapters.forEach(ch=>ch.convs.forEach(cv=>cv.lines.forEach(l=>allLines.push(l))));
  const items=[];
  ws.forEach(it=>{
    const dis=shuffle(ALL.filter(x=>x.ar!==it.w[1])).slice(0,3);
    items.push({kind:'word', play:it.w[0], nl:it.w[0], opts:shuffle([{t:it.w[1],ok:true},...dis.map(d=>({t:d.ar,ok:false}))])});
  });
  picked.forEach(l=>{
    const dis=shuffle(allLines.filter(x=>x[1]!==l[1])).slice(0,3);
    items.push({kind:'sent', play:l[0], nl:l[0], opts:shuffle([{t:l[1],ok:true},...dis.map(d=>({t:d[1],ok:false}))])});
  });
  LQ={id:key,i:0,right:0,items:shuffle(items),locked:false};
  paintListen();
}
function paintListen(){
  const st=document.getElementById('stage'); if(!st) return;
  if(LQ.i>=LQ.items.length) return paintDrillScore('listen', LQ.right, LQ.items.length, LQ.id);
  const it=LQ.items[LQ.i];
  st.innerHTML=`
    <div class="qhead"><span>استماع ${LQ.i+1} من ${LQ.items.length}</span><span>صح: ${LQ.right}</span></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${LQ.i/LQ.items.length*100}%;background:${CHAPTER[LQ.id].color}"></i></div>
    <div class="qcard fade">
      <button class="btn btn-p" style="font-size:22px;padding:20px 34px" onclick="speakRate('${esc(it.play).replace(/'/g,"\\\\'")}',1)">🎧</button>
      <div class="q" style="margin-top:12px">${it.kind==='word'?'اسمع الكلمة واختار معناها':'اسمع الجملة واختار معناها'}</div>
      <div style="margin-top:6px;font-size:11.5px;color:var(--muted)">تقدر تسمعها أكتر من مرة</div>
    </div>
    <div>${it.opts.map((o,i)=>`<button class="opt" onclick="answerListen(${i})">${esc(o.t)}</button>`).join('')}</div>`;
  setTimeout(()=>speakRate(it.play, 1), 350);
}
function answerListen(i){
  if(LQ.locked) return; LQ.locked=true;
  const it=LQ.items[LQ.i], btns=document.querySelectorAll('.opt');
  btns.forEach((b,j)=>{ if(it.opts[j].ok) b.classList.add('correct'); });
  if(it.opts[i].ok) LQ.right++; else btns[i].classList.add('wrong');
  setTimeout(()=>{ LQ.i++; LQ.locked=false; paintListen(); }, it.opts[i].ok?800:1500);
}

/* ---------- writing ---------- */
let WQ={id:null,i:0,right:0,items:[],done:false};
function norm(s){ return (s||'').toLowerCase().replace(/[.,!?;:'"()]/g,'').replace(/\s+/g,' ').trim(); }
function initWrite(key){
  const c=CHAPTER[key]; if(!c) return;
  S.last.c=key; save();
  const pool=c.words.map((w,i)=>({wid:key+':'+i,w}));
  const ws=shuffle(pool.slice()).slice(0,Math.min(4,pool.length));
  const items=ws.map(it=>({kind:'word', ask:it.w[1], em:it.w[3], hint:it.w[2], answer:it.w[0]}));
  const lines=[]; c.convs.forEach(cv=>cv.lines.forEach(l=>lines.push(l)));
  shuffle(lines.slice()).slice(0,Math.min(2,lines.length)).forEach(l=>{
    const words=l[0].split(' ');
    const cand=words.filter(w=>w.replace(/[^A-Za-z]/g,'').length>4);
    if(!cand.length) return;
    const target=cand[Math.floor(Math.random()*cand.length)].replace(/[.,!?]/g,'');
    items.push({kind:'cloze', ask:l[1], sentence:l[0].replace(target,'____'), answer:target, hint:''});
  });
  WQ={id:key,i:0,right:0,items:shuffle(items),done:false};
  paintWrite();
}
function paintWrite(){
  const st=document.getElementById('stage'); if(!st) return;
  if(WQ.i>=WQ.items.length) return paintDrillScore('write', WQ.right, WQ.items.length, WQ.id);
  const it=WQ.items[WQ.i];
  st.innerHTML=`
    <div class="qhead"><span>كتابة ${WQ.i+1} من ${WQ.items.length}</span><span>صح: ${WQ.right}</span></div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${WQ.i/WQ.items.length*100}%;background:${CHAPTER[WQ.id].color}"></i></div>
    <div class="qcard fade">
      ${it.kind==='word'? `<div class="em">${it.em}</div><div style="font-size:22px;font-weight:900;margin-top:4px">${esc(it.ask)}</div>
        <div class="q" style="margin-top:6px">اكتب الكلمة بالهولندي${it.hint?` · النطق: ${esc(it.hint)}`:''}</div>`
      : `<div class="q">أكمل الجملة بالكلمة الناقصة</div>
        <div class="nl" style="font-size:17px;font-weight:800;margin-top:8px">${esc(it.sentence)}</div>
        <div style="font-size:12.5px;color:var(--muted);margin-top:6px">${esc(it.ask)}</div>`}
    </div>
    <input class="search" id="winput" placeholder="اكتب هنا…" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div id="wfeed" style="min-height:26px;margin-top:10px;font-size:13.5px;font-weight:700"></div>
    <button class="btn btn-p" style="width:100%;margin-top:6px" onclick="checkWrite()">تحقق</button>`;
  const el=document.getElementById('winput'); el.focus();
  el.addEventListener('keydown', e=>{ if(e.key==='Enter') checkWrite(); });
}
function checkWrite(){
  const el=document.getElementById('winput'); if(!el) return;
  const it=WQ.items[WQ.i]; const ok=norm(el.value)===norm(it.answer);
  const f=document.getElementById('wfeed');
  if(ok){ WQ.right++; f.innerHTML='<span style="color:var(--ok)">✓ صح كده</span>'; }
  else { f.innerHTML=`<span style="color:var(--bad)">الصح: </span><span class="nl" style="color:var(--bad)">${esc(it.answer)}</span>`; }
  el.disabled=true;
  setTimeout(()=>{ WQ.i++; paintWrite(); }, ok?800:1900);
}

/* ---------- drill score ---------- */
function paintDrillScore(kind, right, total, id){
  const pct=Math.round(right/total*100);
  const c=CHAPTER[id];
  document.getElementById('stage').innerHTML=`
    <div class="score fade">
      <div style="font-size:40px">${pct>=80?'🏆':pct>=50?'💪':'📚'}</div>
      <div class="big">${right} / ${total}</div>
      <p style="color:var(--muted);font-size:13px;margin:4px 0 0">${kind==='listen'?'تمرين استماع':'تمرين كتابة'} · ${esc(c.name)}</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap">
        <button class="btn btn-p" onclick="${kind==='listen'?`initListen('${id}')`:`initWrite('${id}')`}">تمرين تاني</button>
        <button class="btn btn-o" onclick="go('#/chapter/${id}')">الفصل</button>
      </div>
    </div>`;
}
function viewListen(id){
  const c=CHAPTER[id]; if(!c) return '<p>الفصل مش موجود</p>';
  return `<a class="back" href="#/chapter/${id}">‹ ${esc(c.name)}</a><div id="stage"></div>`;
}
function viewWrite(id){
  const c=CHAPTER[id]; if(!c) return '<p>الفصل مش موجود</p>';
  return `<a class="back" href="#/chapter/${id}">‹ ${esc(c.name)}</a><div id="stage"></div>`;
}

/* ---------- Dutch TV ads ---------- */
let ADL=[];
function adsOf(lvl){ return (DATA.ads||[]).filter(a=>a.level===lvl); }
function viewAds(lvl){
  const ads=adsOf(lvl);
  return `<div class="sect" style="margin-top:16px"><h3>إعلانات هولندية · ${lvl}</h3><span>${ads.length} إعلان بصوت وسرعة طبيعية</span></div>
  <p style="font-size:12.5px;color:var(--muted);margin:0 0 12px">إعلانات مكتوبة بأسلوب إعلانات التلفزيون الهولندي: براند، شعار، ومبالغة. اسمع الأول، وبعدين اختبر فهمك.</p>
  <div class="stagger">${ads.map((a,i)=>`<a class="conv" href="#/ad/${lvl}/${i}">
    <div class="e">${a.emoji}</div>
    <div style="flex:1"><div style="font-weight:800;font-size:14px">${esc(a.title)}</div>
    <div style="font-size:11.5px;color:var(--muted)">${a.seconds} ثانية · ${a.lines.length} جملة · ${a.questions.length} أسئلة</div></div>
    <div style="color:var(--muted)">›</div></a>`).join('')}</div>`;
}
function viewAd(lvl, idx){
  const ads=adsOf(lvl); const a=ads[idx]; if(!a) return '<p>الإعلان مش موجود</p>';
  return `<a class="back" href="#/ads/${lvl}">‹ الإعلانات</a>
  <section class="chhead fade" style="--ac:#22303F">
    <div class="e">${a.emoji}</div><h2>${esc(a.title)}</h2>
    <p>${a.seconds} ثانية · سرعة كلام طبيعية</p>
    <div class="row"><button class="btn" onclick="playAd(${idx})">▶ اسمع الإعلان</button></div>
  </section>
  <div class="sect"><h3>نص الإعلان</h3><span>هولندي + معنى</span></div>
  <div class="list">${a.lines.map(l=>`<div class="line">
    <div class="nl"><button class="sp" onclick="speakRate('${esc(l[0]).replace(/'/g,"\\\\'")}',1)">🔊</button><span>${esc(l[0])}</span></div>
    <div class="ar">${esc(l[1])}</div></div>`).join('')}</div>
  <div class="sect"><h3>أسئلة الفهم</h3><span>${a.questions.length} أسئلة</span></div>
  <div id="adq">${a.questions.map((q,qi)=>`<div class="gram"><h4>${qi+1}. ${esc(q[0])}</h4>
    ${q[1].map((o,oi)=>`<button class="opt" data-q="${qi}" data-o="${oi}" onclick="adAnswer(${idx},${qi},${oi},this)">${esc(o)}</button>`).join('')}</div>`).join('')}</div>`;
}
function playAd(idx){
  const a=ADL[idx]||adsOf(curLevel())[idx]; if(!a) return;
  chime('start');
  speakSeq(a.lines.map(l=>l[0]), 1);
  setTimeout(()=>chime('end'), 600 + a.lines.length*3000);
}
function adAnswer(idx, qi, oi, el){
  const a=ADL[idx]||adsOf(curLevel())[idx]; if(!a) return;
  const q=a.questions[qi]; const ok=(oi===q[2]);
  const box=el.parentElement;
  box.querySelectorAll('.opt').forEach(b=>{ b.disabled=true; });
  el.classList.add(ok?'correct':'wrong');
  if(!ok){ const right=box.querySelectorAll('.opt')[q[2]]; if(right) right.classList.add('correct'); }
}


/* ---------- 5000 common words ---------- */
let W5PAGE = 40;
function viewW5k(){
  return `<a class="back" href="#/">‹ الرئيسية</a>
  <section class="chhead fade" style="--ac:#22303F">
    <div class="e">📚</div>
    <h2>5000 كلمة شائعة</h2>
    <p>${W5.length} كلمة مرتبة بالأهمية · كل كلمة بجملة مثال ونطق وصورة</p>
    <div class="row"><button class="btn" onclick="go('#/w5kcards')">🗂️ بطاقات</button>
    <button class="btn" onclick="shuffleW5()">🔀 عشوائي</button></div>
  </section>
  <input class="search" id="w5q" placeholder="اكتب بالهولندي أو بالعربي…" autocomplete="off" style="margin-top:14px">
  <div id="w5list" style="margin-top:12px"></div>
  <div id="w5more" style="text-align:center;margin:10px 0 26px"></div>`;
}
function initW5k(){
  W5PAGE = 40;
  const el = document.getElementById('w5q');
  el.addEventListener('input', ()=>{ W5PAGE=40; paintW5k(); });
  paintW5k();
}
function paintW5k(){
  const q = (document.getElementById('w5q').value||'').trim().toLowerCase();
  const rows = q ? W5.filter(w=>w.nl.toLowerCase().includes(q)||w.ar.includes(q)||w.pr.includes(q)) : W5;
  const shown = rows.slice(0, W5PAGE);
  document.getElementById('w5list').innerHTML = shown.length ? shown.map(w=>{
    const on=S.learned[w.id];
    return `<div class="w" style="flex-wrap:wrap">
      <div class="em">${w.em}</div>
      <div class="mid">
        <div class="nl">${esc(w.nl)}</div>
        <div class="ar">${esc(w.ar)}</div>
        <div class="pr">${esc(w.pr)}</div>
        <div class="ex-line"><span class="nl">${esc(w.ex)}</span><div>${esc(w.exa)}</div></div>
      </div>
      <div class="act">
        <button class="mini" onclick="speakRate('${esc(w.nl).replace(/'/g,"\\\\'")}',1)">🔊</button>
        <button class="mini" onclick="speakRate('${esc(w.ex).replace(/'/g,"\\\\'")}',1)">▶</button>
        <button class="mini ${on?'on':''}" onclick="toggleLearn('${w.id}',this)">${on?'✓':'+'}</button>
      </div></div>`;
  }).join('') : `<p style="color:var(--muted);font-size:13px">مفيش نتايج.</p>`;
  const more = document.getElementById('w5more');
  more.innerHTML = rows.length > W5PAGE ? `<button class="btn btn-o" onclick="W5PAGE+=40;paintW5k()">عرض ${Math.min(40, rows.length-W5PAGE)} كلمة كمان</button>` : '';
}
function shuffleW5(){
  W5.sort(()=>Math.random()-0.5); W5PAGE=40; paintW5k(); toast('اتخلطت ✅');
}
let W5C={i:0,flipped:false};
function viewW5kCards(){
  return `<a class="back" href="#/w5k">‹ 5000 كلمة شائعة</a><div id="stage"></div>`;
}
function initW5kCards(){ W5C={i:0,flipped:false}; paintW5Card(); }
function paintW5Card(){
  const st=document.getElementById('stage'); if(!st) return;
  const w=W5[W5C.i];
  st.innerHTML=`
    <div class="count">${W5C.i+1} / ${W5.length} · 5000 كلمة شائعة</div>
    <div class="card-stage">
      <div class="flip ${W5C.flipped?'back':''}" onclick="W5C.flipped=!W5C.flipped;paintW5Card()">
        <div class="face">
          <div class="em">${w.em}</div>
          <div class="nl">${esc(w.nl)}</div>
          <div class="hint">اضغط تشوف المعنى والجملة</div>
        </div>
        <div class="face two">
          <div class="ar">${esc(w.ar)}</div>
          <div class="pr">${esc(w.pr)}</div>
          <div class="ex-line" style="border:0"><div class="nl" style="font-size:14px">${esc(w.ex)}</div><div>${esc(w.exa)}</div></div>
        </div>
      </div>
    </div>
    <div class="cardbar">
      <button class="cbtn again" onclick="w5move(-1)">السابق</button>
      <button class="mini" style="width:48px;height:48px;font-size:18px" onclick="speakRate('${esc(w.nl).replace(/'/g,"\\\\'")}',1)">🔊</button>
      <button class="cbtn good" onclick="w5mark()">حفظتها ✓</button>
    </div>`;
}
function w5move(d){ W5C.i=(W5C.i+d+W5.length)%W5.length; W5C.flipped=false; paintW5Card(); }
function w5mark(){ S.learned[W5[W5C.i].id]=Date.now(); save(); W5C.flipped=false; w5move(1); }

function todayStr(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function updateStreak(){
  const t=todayStr(); const st=S.streak||{n:0,last:''};
  if(st.last!==t){
    const y=new Date(); y.setDate(y.getDate()-1);
    const ys=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate();
    st.n = (st.last===ys) ? (st.n||0)+1 : 1;
    st.last=t; S.streak=st; save();
  }
  const el=document.getElementById('streak');
  if(el) el.innerHTML='<svg class="ico" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px"><path d="M12 2s5 5.5 5 10a5 5 0 0 1-10 0c0-1.7.8-3.2 1.6-4.3.5 1.6 1.6 2.3 2.4 2.3 0-2.6-1-5.6 1-8z"/></svg> '+(st.n||0);
}


/* ---------- inline SVG icons (no emoji dependency) ---------- */
const ICO = {
 home:'<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 chat:'<path d="M21 12a8 8 0 0 1-8 8H8l-4 3v-4.5A8 8 0 1 1 21 12z"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h7M8 11h7"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 cards:'<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 ear:'<path d="M6 9a6 6 0 1 1 12 0c0 3-2 4-3 6s-1 4-3 4-3-1-3-3"/><path d="M12 9a2 2 0 1 1 4 0"/>',
 pen:'<path d="M4 20h4L20 8l-4-4L4 16z"/>',
 tv:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-4 1 2-5z"/>',
 speak:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 fire:'<path d="M12 2s5 5.5 5 10a5 5 0 0 1-10 0c0-1.7.8-3.2 1.6-4.3.5 1.6 1.6 2.3 2.4 2.3 0-2.6-1-5.6 1-8z"/>',
 award:'<circle cx="12" cy="9" r="5"/><path d="m8.5 13.5-1.5 7 5-3 5 3-1.5-7"/>',
 play:'<path d="M7 4l13 8-13 8z"/>',
  stairs:'<path d="M3 20h5v-4h4v-4h4V8h5"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
};
function ico(name, size){
  const s = size||20;
  return `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICO[name]||''}</svg>`;
}

/* ---------- boot ---------- */
document.getElementById('btnAudioTest').innerHTML = ico('speak',18);
document.getElementById('btnAudioTest').addEventListener('click', ()=>speak('Hallo, welkom bij de Nederlandse woorden.'));
climbMigrate();
updateStreak();
render();
if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{})); }
