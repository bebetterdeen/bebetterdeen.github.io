{
const V=window.BB_VERSES;
const DUAS=window.BB_DUAS;
const CITIES=window.BB_CITIES||[];
const PRAY=["Fajr","Dhuhr","Asr","Maghrib","Isha"];
const PH=[["سُبْحَانَ ٱللَّهِ","SubhanAllah","Glory be to Allah"],["ٱلْحَمْدُ لِلَّهِ","Alhamdulillah","All praise is for Allah"],["ٱللَّهُ أَكْبَرُ","Allahu Akbar","Allah is the Greatest"],["أَسْتَغْفِرُ ٱللَّهَ","Astaghfirullah","I seek Allah's forgiveness"],["لَا إِلَٰهَ إِلَّا ٱللَّهُ","La ilaha illallah","There is no god but Allah"]];
const AFTER=[33,33,34];
// The first palette is the default. Backups store the index, so add new ones at the end.
const PAL=[["Cobalt","#1d3fa6","#2cc4bb"],["Ocean","#2563eb","#38bdf8"],["Rose","#e11d63","#fb7185"],["Sunset","#ea580c","#fbbf24"],["Lavender","#7c3aed","#c084fc"],["Graphite","#334155","#94a3b8"],["Teal","#0f766e","#2dd4bf"],["Gold","#b7791f","#f6d365"],["Emerald","#0e9f6e","#34d399"]];
const CATS=["All","Saved",...new Set(DUAS.map(d=>d[0]))];
const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const MOODS=["Rough","Low","Okay","Good","Great"];
const PROMPTS=["One thing I'm grateful for today","What did I learn today?","What would make tomorrow better?","Who made my day better, and how?","A moment I felt close to Allah today","What am I proud of today?","What drained me today, and what helped?"];
const CHEERS=["Small deeds done consistently add up. Keep going.","MashaAllah. Keep showing up.","Every day counted. May Allah make it easy to continue.","Consistency beats intensity. Keep it up."];
const {METHODS,calcTimes}=window.BB_PRAYER;
const Y=window.BB_YEAR;
const K="bebetter.v1";
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';
const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const key=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const back=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return d};
const tk=()=>key(back(0));
const wd=k=>(new Date(k+"T12:00").getDay()+6)%7;
const wkOff=()=>(new Date().getDay()+6)%7;
const dayNum=()=>{const n=new Date();return Math.floor(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/864e5)};
const devTz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}catch(e){return "UTC"}})();
let S,adding=false,unfolded={},led=null,planOff=0,yearKey=null,yearFull=false,qEdit=false,openHabit=null,undo=null,tt,cat="All",ac=null,addDays=[0,1,2,3,4,5,6];

/* ---------- prayer times (maths in prayer-times.js) ---------- */
function cityYMD(tz,offDays){const d=new Date(Date.now()+offDays*864e5);let s;try{s=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(d)}catch(e){s=key(d)}return s.split("-").map(Number)}
const tcache={};
function times(off){const p=S.pt;if(!p)return null;const [y,m,d]=cityYMD(p.tz,off),ck=[y,m,d,p.lat,p.lng,p.method,p.asr].join();return tcache[ck]||(tcache[ck]=calcTimes(y,m,d,p.lat,p.lng,p.method,p.asr))}
const P5=[0,2,3,4,5];
const fmt=d=>{try{return d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit",timeZone:S.pt.tz})}catch(e){return d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})}};
function prayState(){
 const T0=times(-1),T=times(0),T1=times(1);if(!T)return null;
 const now=Date.now(),seq=[{i:4,t:T0[5]},...P5.map((ix,i)=>({i,t:T[ix]})),{i:0,t:T1[0]}];
 let c=0;while(c+1<seq.length&&seq[c+1].t<=now)c++;
 return {T,T1,cur:seq[c],next:seq[c+1],now};
}
function prayEnds(i){const T=times(0),T1=times(1);return [T[1],T[3],T[4],T[5],T1[0]][i]}
const pname=i=>i==1&&new Date().getDay()==5?"Jumu'ah":PRAY[i];
function defMethod(tz){return /^America\//.test(tz)?"ISNA":/Riyadh|Aden/.test(tz)?"Makkah":/Dubai|Qatar|Kuwait|Bahrain|Muscat/.test(tz)?"Gulf":/Karachi|Kolkata|Dhaka|Kabul/.test(tz)?"Karachi":/Cairo|Khartoum|Tripoli|Beirut|Damascus|Amman|Baghdad|Jerusalem|Gaza/.test(tz)?"Egypt":/Kuala_Lumpur|Singapore|Jakarta|Brunei/.test(tz)?"SEA":"MWL"}
const defAsr=tz=>/Karachi|Kolkata|Dhaka|Kabul|Tashkent|Almaty/.test(tz)?2:1;
function cityPt(c,auto){return {name:c[0],lat:c[2],lng:c[3],tz:c[4],method:defMethod(c[4]),asr:defAsr(c[4]),auto:!!auto}}

/* ---------- state ---------- */
// A new user starts empty; "fresh" keeps the first-run setup on screen until it's finished.
const blank=()=>({habits:[],log:{},sample:false,fresh:true});
function load(){try{const j=JSON.parse(localStorage.getItem(K));if(j&&j.habits&&j.log)return j}catch(e){}return null}
function save(){led=null;const t=S.log[tk()];if(t)t.v=[hCount(tk()),hList(tk()).length];try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}cloudSave()}
function norm(j){
S=Object.assign({pal:0,custom:null,mode:"auto",vo:{},fav:[],tb:{m:"after",i:0,n:0,t:33},rev:{},ms:null,q:[0,0,0,0,0]},j||blank());led=null;
// Older days have no habit totals. Fix them now, so later changes to the habit list can't rewrite the past.
for(const k in S.log)if(k<tk()&&!S.log[k].v){const l=hList(k);S.log[k].v=[l.filter(h=>S.log[k].h.includes(h.id)).length,l.length]}
if(!("pt" in S)){const c=CITIES.find(c=>c[4]==devTz);S.pt=c?cityPt(c,true):null}}

const day=k=>S.log[k]||{s:[0,0,0,0,0],h:[]};
const edit=k=>{const d=S.log[k]||(S.log[k]={s:[0,0,0,0,0],h:[]});d.d=d.d||0;return d};
const sched=(h,k)=>!h.days||h.days.includes(wd(k));
const hList=k=>S.habits.filter(h=>sched(h,k));
const sCount=k=>day(k).s.filter(Boolean).length;
const hCount=k=>{const d=day(k);return d.v&&k<tk()?d.v[0]:hList(k).filter(h=>d.h.includes(h.id)).length};
const hTotal=k=>{const d=day(k);return d.v&&k<tk()?d.v[1]:hList(k).length};
const frac=k=>(sCount(k)+hCount(k))/(5+hTotal(k));
/* Kept, grace and missed days (rules in year.js), from the first day anything was marked */
const used=d=>d.s.some(Boolean)||d.h.length||d.d||d.mo||d.ex||(d.j||"").trim();
function ledger(){const t=tk();if(!led||led.t!=t){const start=Object.keys(S.log).filter(k=>k<=t&&used(S.log[k])).sort()[0];
 led={t,start,days:Y.ledger(start,t,k=>({s:day(k).s,ex:day(k).ex,done:hCount(k),total:hTotal(k)}))}}return led}
const allSalah=k=>day(k).s.every(Boolean);
function salahStreak(){let c=0;for(let n=0;n<4000;n++){const k=key(back(n));if(allSalah(k))c++;else if(n&&!day(k).ex)break}return c}
function hStreak(h){const days=ledger().days;let c=0;for(let n=0;n<800;n++){const k=key(back(n));if(day(k).h.includes(h.id)&&sched(h,k))c++;else if(n&&sched(h,k)&&days[k]!="grace")break}return c}
const amount=h=>h.g?h.g+(h.u?" "+h.u:""):"";
const counts=h=>h.g>1&&h.g<=20; // small amounts are counted one by one, larger ones are ticked once
const soFar=(h,d)=>d.h.includes(h.id)?h.g:Math.min(h.g-1,(d.c||{})[h.id]||0);
function daysLabel(ds){if(!ds||ds.length==7)return "";const s=ds.slice().sort().join();if(s=="0,1,2,3,4")return "Weekdays";if(s=="5,6")return "Weekends";return ds.slice().sort().map(i=>DAYS[i].slice(0,3)).join(" ")}
const dayChips=(sel,attr)=>DAYS.map((d,i)=>`<button type="button" data-${attr}="${i}" aria-pressed="${sel.includes(i)}" aria-label="${d}">${d[0]}</button>`).join("");
function face(m){const c=(m-3)*5;return `<svg class="face" viewBox="0 0 40 40" aria-hidden="true"><circle class="fc" cx="20" cy="20" r="17"/><circle cx="14" cy="17" r="2.3"/><circle cx="26" cy="17" r="2.3"/><path d="M12.5 ${27-c/2}Q20 ${27+c} 27.5 ${27-c/2}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`}

norm(load());

/* ---------- motion helpers ---------- */
function burst(el,n=12,spread=46,conf=false){
 if(RM||!el)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 const cs=getComputedStyle(document.documentElement),cols=[cs.getPropertyValue("--a"),cs.getPropertyValue("--a2"),"#fff"];
 for(let i=0;i<n;i++){const p=document.createElement("i");p.className="pt";p.style.background=cols[i%3];
  if(conf){p.style.borderRadius="2px";p.style.width="7px";p.style.height="12px"}
  document.body.append(p);const a=Math.random()*Math.PI*2,d=spread*(.55+Math.random()*.6),dx=Math.cos(a)*d,dy=Math.sin(a)*d,rot=Math.random()*540;
  p.animate([{transform:`translate(${cx}px,${cy}px) scale(1)`,opacity:1},{transform:`translate(${cx+dx}px,${cy+dy}px) rotate(${rot/2}deg) scale(1)`,opacity:1,offset:.6},{transform:`translate(${cx+dx*1.1}px,${cy+dy+(conf?80:10)}px) rotate(${rot}deg) scale(.4)`,opacity:0}],{duration:conf?1300:650,easing:"cubic-bezier(.2,.8,.3,1)"}).onfinish=()=>p.remove()}
}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function chime(){try{ac=ac||new AudioContext();const t=ac.currentTime;[[659,0],[880,.18],[1319,.36]].forEach(([fq,s])=>{const o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=fq;g.gain.setValueAtTime(0,t+s);g.gain.linearRampToValueAtTime(.18,t+s+.02);g.gain.exponentialRampToValueAtTime(.001,t+s+.9);o.connect(g).connect(ac.destination);o.start(t+s);o.stop(t+s+1)})}catch(e){}}
function wake(){try{ac=ac||new AudioContext();ac.resume()}catch(e){}}

/* ---------- milestones ---------- */
function badge(m,locked){return `<svg class="bdg${locked?" lk":""}" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(50 50)"><rect class="b1" x="-33" y="-33" width="66" height="66" rx="9"/><rect class="b1" x="-33" y="-33" width="66" height="66" rx="9" transform="rotate(45)"/><circle class="b2" r="28"/><ellipse class="b3" cx="-8" cy="-17" rx="15" ry="7" transform="rotate(-25)"/></g><text class="bn" x="50" y="53">${esc(m.n)}</text><text class="bu" x="50" y="67">${esc(m.unit)}</text></svg>`}
function msList(){
 const L=[],logs=Object.values(S.log);
 const ss=salahStreak();
 for(const n of [3,7,14,30,60,100,365])L.push({id:"s"+n,n,goal:n,unit:"days",title:n+"-day salah streak",short:"Salah streak",val:ss});
 for(const h of S.habits){const st=hStreak(h);for(const n of [7,21,30,66,100,365])L.push({id:"h:"+h.id+":"+n,n,goal:n,unit:"days",title:n+"-day streak: "+h.name,short:h.name,val:st})}
 const dt=logs.reduce((a,d)=>a+(d.d||0),0);for(const n of [1000,10000,100000])L.push({id:"d"+n,n:n/1000+"k",goal:n,unit:"dhikr",title:n.toLocaleString()+" dhikr",short:"Dhikr",val:dt});
 const je=logs.filter(d=>d.j&&d.j.trim()).length;for(const n of [7,30,100])L.push({id:"j"+n,n,goal:n,unit:"entries",title:n+" journal entries",short:"Journal",val:je});
 return L;
}
const msq=[];
function checkMs(silent){
 const first=!S.ms;S.ms=S.ms||{};let changed=first;
 for(const m of msList())if(m.val>=m.goal&&!S.ms[m.id]){S.ms[m.id]=tk();changed=true;if(!silent&&!first)msq.push(m)}
 if(changed)save();
 if(msq.length&&$("ov").hidden)showMs();
}
function showMs(){
 const m=msq[0];if(!m){$("ov").hidden=true;return}
 $("ovb").innerHTML=badge(m);$("ovt").textContent=m.title;$("ovs").textContent=CHEERS[Math.floor(Math.random()*CHEERS.length)];
 $("ov").hidden=false;const c=$("ovc");c.style.animation="none";void c.offsetWidth;c.style.animation="";
 setTimeout(()=>burst($("ovb"),70,320,true),300);buzz([30,50,30,50,120]);chime();$("ovx").focus();
}

/* ---------- theme and header ---------- */
/* Any accent can be picked, so the shades that carry text or marks are nudged until they reach the contrast they need. */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=h=>{const [r,g,b]=rgb(h).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)};
const blend=(a,b,t)=>{const q=rgb(b);return "#"+rgb(a).map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,"0")).join("")};
function nudge(c,to,on,min){let o=c;for(let t=.04;contrast(o,on)<min&&t<=1;t+=.04)o=blend(c,to,t);return o}
const DARK="#161c33";
function applyTheme(){
 const r=document.documentElement,[a,a2]=S.custom?[S.custom,blend(S.custom,"#ffffff",.45)]:(PAL[S.pal]||PAL[0]).slice(1);
 const deep=nudge(a,"#000000","#ffffff",6.2);
 const vars={a,a2,deep,lift:nudge(a,"#ffffff",DARK,5.5),hab:nudge(a2,"#000000","#ffffff",4.8),habd:nudge(a2,"#ffffff",DARK,5.5),spark:nudge(a2,"#ffffff",deep,5)};
 for(const k in vars)r.style.setProperty("--"+k,vars[k]);
 document.querySelector('meta[name="theme-color"]').content=deep;
 r.classList.toggle("m-light",S.mode=="light");r.classList.toggle("m-dark",S.mode=="dark");
}
function renderHeader(){
 const now=new Date();let t=now.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
 try{const hp=new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{day:"numeric",month:"long"}).formatToParts(now),part=n=>hp.find(p=>p.type==n).value;t+=" · "+part("day")+" "+part("month").replace(/[ʻʿ]/g,"")}catch(e){}
 $("gdate").textContent=t;
}

/* ---------- today ---------- */
let lastNext=null;
function renderPrayer(){
 const el=$("ptbody"),st=prayState();
 if(!st){lastNext=null;el.innerHTML=`<h1 id="greet" tabindex="-1">Assalamu alaikum</h1><p>Set your city for prayer times.</p><button class="city" data-go="settings" data-focus="csearch">Set your city</button><p id="scount"></p>`;return}
 const {next}=st;lastNext=next.t.getTime();
 el.innerHTML=`<h1 id="greet" tabindex="-1">${pname(next.i)} in</h1><span class="cd" id="cdt"></span><p>at ${fmt(next.t)}, ${esc(S.pt.name)}</p><p id="scount"></p>`;
 ptTick(true);
}
function ptTick(quiet){
 const st=prayState();if(!st)return;
 if(st.next.t.getTime()!=lastNext){const was=lastNext;unfolded={};renderPrayer();renderToday();if(was&&!quiet&&!document.hidden){toast("It's time for "+pname(st.cur.i));chime();buzz([60,80,60])}return}
 const left=Math.max(1,Math.ceil((st.next.t-st.now)/6e4)),h=Math.floor(left/60),m=left%60;
 const t=h?h+":"+String(m).padStart(2,"0"):m+"<small>min</small>",cd=$("cdt");if(cd&&cd.dataset.v!=t){cd.dataset.v=t;cd.innerHTML=t}
}

/* The day's star: ten kites round a centre. Even kites are the prayers, and the one after each is its habits.
   A prayer with no habits fills both. Habits for any time only count towards the gold centre. */
const starPt=(r,deg)=>{const a=deg*Math.PI/180;return (r*Math.sin(a)).toFixed(1)+" "+(-r*Math.cos(a)).toFixed(1)};
$("star").innerHTML=Array.from({length:10},(_,i)=>{const g=i*36;return `<path style="--n:${i}" d="M${[starPt(94,g),starPt(68.3,g+18),starPt(41.4,g),starPt(68.3,g-18)].join("L")}Z"/>`}).join("")+`<path d="M${Array.from({length:20},(_,i)=>starPt(i%2?60.8:32.6,i*18)).join("L")}Z"/><text y="12"></text>`;
function renderStar(k,curI){
 const d=day(k),hs=hList(k),done=sCount(k)+hCount(k),all=5+hs.length,el=$("star").children;
 PRAY.forEach((_,i)=>{
  const p=d.s[i]?1:0,mine=hs.filter(h=>h.p===i),f=mine.length?mine.filter(h=>d.h.includes(h.id)).length/mine.length:p;
  [[p,"#fff",i==curI&&!p],[f,"var(--spark)",i==curI&&p&&f<1]].forEach(([part,colour,now],j)=>{
   const s=el[i*2+j].style;
   s.fill=part?`color-mix(in oklab,${colour} ${Math.round(35+part*65)}%,var(--deep))`:"var(--deep)";
   s.stroke=now?"var(--gold)":part?"var(--deep)":"color-mix(in oklab,#fff 50%,var(--deep))";s.strokeWidth=now?3.5:part?3:1.6});
 });
 const full=done==all;
 el[10].style.fill=full?"var(--gold)":"color-mix(in oklab,#000 18%,var(--deep))";
 el[11].textContent=done;el[11].style.fill=full?"#141b33":"#fff";
 $("scount").textContent=full?"All "+all+" done, alhamdulillah":done+" of "+all+" done today";
}

// The part of the star that was just filled swells for a moment. A finished day turns the whole star once.
function pulse(parts,full){
 if(RM)return;const el=$("star").children,ease="cubic-bezier(.3,.7,.2,1)";
 if(full)for(let i=0;i<11;i++)el[i].animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:1400,easing:ease});
 else for(const i of parts)el[i].animate([{transform:"scale(1)"},{transform:"scale(1.13)"},{transform:"scale(1)"}],{duration:450,easing:ease});
 el[11].animate([{transform:"scale(1)"},{transform:"scale(1.25)"},{transform:"scale(1)"}],{duration:400,easing:ease});
}

const MARK=d=>`<svg class="mk" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/><path d="M8.6 12.300l2.3 2.3 4.5-4.700"/></svg>`;
const PMARK=MARK("M12 1l3.200 3.300h4.500v4.500L23 12l-3.300 3.200v4.500h-4.500L12 23l-3.200-3.300H4.300v-4.500L1 12l3.300-3.200V4.300h4.500z"),HMARK=MARK("M12 2.500L21.500 12 12 21.500 2.500 12z");
const WHEN=["After Fajr","After Dhuhr","After Asr","After Maghrib","After Isha","Any time"];
const whenOpts=p=>WHEN.map((w,i)=>`<option value="${i}"${(p??5)===i?" selected":""}>${w}</option>`).join("");
const setWhen=(h,v)=>{if(+v<5)h.p=+v;else delete h.p};
function habitRow(h,k){const d=day(k),on=d.h.includes(h.id),st=hStreak(h),id=esc(h.id),n=st?st+" day"+(st==1?"":"s"):"",step=counts(h),c=step?soFar(h,d):0;
 const sm=[step?c+" of "+amount(h):"",step?n:""].filter(Boolean).join(" · ");
 return `<div class="hrow"><button class="hab${on?" on":""}" data-h="${id}" aria-pressed="${on}">${HMARK}<span class="hn">${esc(h.name)}${h.g&&!step?`<span class="am">, ${esc(amount(h))}</span>`:""}${sm?`<small>${esc(sm)}</small>`:""}</span>${n&&!step?`<span class="sk" aria-label="${st} day streak">${n}</span>`:""}</button>${step?`<button class="stp" data-dec="${id}" aria-label="One less: ${esc(h.name)}"${c?"":" disabled"}>−</button><button class="stp" data-inc="${id}" aria-label="One more: ${esc(h.name)}"${on?" disabled":""}>+</button>`:""}</div>`}
// Redraws part of the page without losing the keyboard focus inside it.
function redraw(box,html){
 const af=document.activeElement,n=box.contains(af)&&["s","h","fold","dec","inc","t","tdel","off"].find(n=>n in af.dataset),v=n&&af.dataset[n];
 box.innerHTML=html;if(n)box.querySelector(`[data-${n}="${CSS.escape(v)}"]`)?.focus({preventScroll:true});
}
function renderToday(){
 const k=tk(),d=day(k),hs=hList(k),st=prayState(),T=st&&st.T,box=$("secs");
 const curI=st?PRAY.findIndex((_,i)=>T[P5[i]].getTime()==st.cur.t.getTime()):-1;
 redraw(box,PRAY.map((_,i)=>{
  const mine=hs.filter(h=>h.p===i),n=mine.filter(h=>d.h.includes(h.id)).length,on=!!d.s[i],now=i==curI,past=!!st&&!now&&T[P5[i]]<=st.now;
  const later=!!st&&!now&&!past,folds=mine.length&&(later||past&&on&&n==mine.length),open=!folds||unfolded[i];
  const time=T?fmt(T[P5[i]])+(i==0&&now?", sunrise "+fmt(T[1]):""):"";
  return `<section class="ps${now?" now":""}"><div class="sh"><h2><button class="${on?"on":""}" data-s="${i}" aria-pressed="${on}">${PMARK}<span>${pname(i)}</span><span class="st">${time}</span>${d.s[i]==2?'<span class="tag">Late</span>':""}</button></h2>${now?'<span class="nw">Now</span>':folds?`<button class="fold" data-fold="${i}" aria-expanded="${!!open}">${n?n+" of ":""}${mine.length} habit${mine.length==1?"":"s"}</button>`:""}</div>${open?mine.map(h=>habitRow(h,k)).join(""):""}</section>`}).join("")
  +(any=>any.length?`<section class="ps any"><h2>Any time</h2>${any.map(h=>habitRow(h,k)).join("")}</section>`:"")(hs.filter(h=>h.p===undefined)));
 renderStar(k,curI);
 const rest=S.habits.filter(h=>!sched(h,k));
 $("hrest").hidden=!rest.length;$("hrest").textContent="Rest day today: "+rest.map(h=>h.name).join(", ");$("snote").hidden=!S.sample;
 renderAsk();
 renderTasks();renderMood();renderVerse(false);
}
/* Daily tasks: one-off to-dos for a single day, kept in that day's log as t:[{id,n,d}] */
function carryFrom(){const k=tk(),have=new Set((day(k).t||[]).map(x=>x.from).filter(Boolean));
 for(let n=1;n<=7;n++){const kk=key(back(n)),left=(day(kk).t||[]).filter(x=>!x.d&&!x.m&&!have.has(kk+"/"+x.id));if(left.length)return{kk,n,left}}return null}
const taskRows=(k,del)=>(day(k).t||[]).map(x=>`<div class="trow"><button class="row${x.d?" on":""}" data-t="${esc(x.id)}" data-k="${k}" aria-pressed="${!!x.d}"><span class="tick">${CHK}</span><span class="nm"><span>${esc(x.n)}</span></span></button>${del?`<button class="x" data-tdel="${esc(x.id)}" data-k="${k}" aria-label="Delete ${esc(x.n)}">✕</button>`:""}</div>`).join("");
function renderTasks(){
 const k=tk(),ts=day(k).t||[],done=ts.filter(x=>x.d).length,c=carryFrom(),cb=$("tcarry");
 $("tsec").hidden=!ts.length&&!c;
 $("tcount").textContent=!ts.length?"":done==ts.length?"All done":done+" of "+ts.length+" done";
 redraw($("tasks"),taskRows(k));
 cb.hidden=!c;if(c)cb.textContent="Bring over "+c.left.length+" unfinished from "+dayName(c.n);
}
const dayName=n=>n==1?"yesterday":DAYS[(back(n).getDay()+6)%7];
const andList=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a.at(-1);

/* Asks once about prayers left unmarked in the last three days: the app can't know if they were missed or just not ticked. */
function askDay(){const {start}=ledger();for(let n=1;n<=3;n++){const k=key(back(n)),d=day(k);if(start&&k>=start&&!d.qk&&!d.ex&&!allSalah(k))return {n,k,left:[0,1,2,3,4].filter(i=>!d.s[i])}}return null}
function renderAsk(){
 const a=S.fresh?null:askDay(),el=$("ask");el.hidden=!a;if(!a){el.innerHTML="";return}
 const one=a.left.length==1;
 el.innerHTML=`<p>${a.left.length==5?"No prayers were":esc(andList(a.left.map(i=>i==1&&back(a.n).getDay()==5?"Jumu'ah":PRAY[i])))+(one?" wasn't":" weren't")} marked ${dayName(a.n)}.</p><div><button class="out" data-ask="prayed">I prayed ${one?"it":"them"}</button><button class="out" data-ask="owe">Add to make-up list</button><button class="ghost" data-ask="excused">I was excused</button><button class="ghost" data-ask="skip">Skip</button></div>`;
}

/* ---------- plan ---------- */
const planKey=()=>key(back(-planOff));
const hijriText=k=>{const h=Y.hijri(k);return h?h.d+" "+Y.MONTHS[h.m-1]:""};
const whenText=h=>[WHEN[h.p??5],amount(h),daysLabel(h.days)].filter(Boolean).join(" · ");
function habitEditor(h){const id=esc(h.id);
 return `<details class="he" data-hid="${id}"${openHabit==h.id?" open":""}><summary><strong>${esc(h.name)}</strong><small>${esc(whenText(h))}</small></summary>
 <label class="f">Habit<input type="text" data-f="name" value="${esc(h.name)}" maxlength="40"></label>
 <div class="two"><label class="f">Amount (optional)<input type="number" data-f="g" min="1" max="9999" step="1" inputmode="numeric" value="${h.g||""}"></label><label class="f">Unit<input type="text" data-f="u" maxlength="16" list="units" value="${esc(h.u||"")}"></label></div>
 <label class="f">When<select data-f="p">${whenOpts(h.p)}</select></label>
 <div class="days" role="group" aria-label="Days">${dayChips(h.days||[0,1,2,3,4,5,6],"day")}</div>
 <button class="ghost danger" data-del="${id}">Delete habit</button></details>`}
function renderPlan(){
 const k=planKey(),hs=hList(k),fast=Y.fast(k),long=n=>back(-n).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
 redraw($("wk"),[0,1,2,3,4,5,6].map(n=>{const kk=key(back(-n)),d=back(-n),left=(day(kk).t||[]).filter(x=>!x.d).length;
  return `<button data-off="${n}" aria-pressed="${n==planOff}" aria-label="${long(n)}${left?", "+left+" to do":""}"><span>${n?d.toLocaleDateString(undefined,{weekday:"short"}):"Today"}</span><b>${d.getDate()}</b><i class="${left?"f":""}"></i></button>`}).join(""));
 $("pday").textContent=planOff==0?"Today":planOff==1?"Tomorrow":back(-planOff).toLocaleDateString(undefined,{weekday:"long"});$("phij").textContent=hijriText(k);
 $("pfast").hidden=!fast;$("pfast").textContent=fast;
 redraw($("ptasks"),taskRows(k,true)||`<div class="empty">No tasks for this day yet.</div>`);
 $("phab").textContent=hs.length?"Habits that day: "+hs.map(h=>h.name).join(", "):"";
 const up=Y.upcoming(tk(),4);$("ups").closest(".sec").hidden=!up.length;
 if(up.length)$("upnext").textContent=up[0].name+(up[0].in?" in "+up[0].in+" day"+(up[0].in==1?"":"s"):" today");
 $("ups").innerHTML=up.map(u=>`<div><span><strong>${u.name}</strong><small>${new Date(u.k+"T12:00").toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"})}</small></span><span class="sub">${u.in?"in "+u.in+" day"+(u.in==1?"":"s"):"today"}</span></div>`).join("");
 $("habits").innerHTML=S.habits.length?[...S.habits].sort((a,b)=>(a.p??5)-(b.p??5)).map(habitEditor).join(""):`<div class="empty">No habits yet.</div>`;
 $("hadd").hidden=!adding;$("hnew2").hidden=adding;$("hdays").innerHTML=dayChips(addDays,"ad");
}
function renderMood(){
 const k=tk(),d=day(k);
 $("moods").innerHTML=MOODS.map((m,i)=>`<button data-mo="${i+1}" aria-pressed="${d.mo==i+1}">${face(i+1)}${m}</button>`).join("");
 $("jprompt").textContent=PROMPTS[dayNum()%PROMPTS.length];
 if(document.activeElement!=$("jtext"))$("jtext").value=d.j||"";
}
function renderVerse(anim){
 const v=V[(dayNum()+(S.vo[tk()]||0))%V.length];
 if($("ven").textContent==v[4])return;
 $("var").textContent=v[3];$("ven").textContent=v[4];$("vref").textContent="Surah "+v[2]+" · "+v[0]+":"+v[1];
 if(anim){const e=$("verse");e.classList.remove("fade");void e.offsetWidth;e.classList.add("fade")}
}

/* ---------- dhikr ---------- */
function tbCur(){const t=S.tb;return t.m=="after"?{p:PH[t.i],target:AFTER[t.i]}:{p:PH[t.m],target:t.t}}
function renderTasbih(){
 const t=S.tb,c=tbCur();
 $("tmodes").innerHTML=[["after","After salah"],...PH.map((p,i)=>[i,p[1]])].map(([m,l])=>`<button data-m="${m}" aria-pressed="${t.m==m}">${l}</button>`).join("");
 $("tar").textContent=c.p[0];$("ttr").textContent=c.p[1];$("tmean").textContent=c.p[2];
 $("tn").textContent=t.n;$("tof").textContent="of "+c.target;
 const bs=$("beads");if(bs.children.length!=c.target)bs.innerHTML=Array.from({length:c.target},(_,i)=>{const a=(i/c.target)*2*Math.PI;return `<circle cx="${(100+91*Math.sin(a)).toFixed(1)}" cy="${(100-91*Math.cos(a)).toFixed(1)}" r="${c.target>50?2.3:6}"/>`}).join("");
 [...bs.children].forEach((b,i)=>b.classList.toggle("f",i<t.n));
 $("tphase").innerHTML=t.m=="after"?AFTER.map((_,i)=>`<i class="${i<t.i||(i==t.i&&t.n>=AFTER[i])?"f":""}"></i>`).join(""):"";
 $("ttarget").hidden=t.m=="after";for(const b of $("ttarget").children)b.setAttribute("aria-pressed",+b.dataset.t==t.t);
 $("ttoday").textContent=(day(tk()).d||0)+" today";
}
function tap(){
 const t=S.tb,c=tbCur();t.n++;edit(tk()).d++;
 const core=$("bead").querySelector(".core");
 if(!RM){const rp=document.createElement("span");rp.className="rip";$("bead").append(rp);setTimeout(()=>rp.remove(),650);const b=$("tn");b.classList.remove("bump");void b.offsetWidth;b.classList.add("bump")}
 if(t.n>=c.target){
  if(t.m=="after"&&t.i<2){buzz([25,40,25]);burst(core,14,140);renderTasbih();t.i++;t.n=0;setTimeout(renderTasbih,350)}
  else{buzz([40,60,40,60,80]);burst(core,40,220,true);toast(t.m=="after"?"Tasbih complete, may Allah accept it":c.target+" × "+c.p[1]+" complete");renderTasbih();t.n=0;if(t.m=="after")t.i=0;setTimeout(renderTasbih,600);save();setTimeout(()=>checkMs(),900)}
 }else{buzz(8);renderTasbih()}
 save();
}
function renderDuas(){
 $("dcats").innerHTML=CATS.map(c=>`<button data-c="${c}" aria-pressed="${c==cat}">${c}</button>`).join("");
 const list=DUAS.map((d,i)=>[d,i]).filter(([d,i])=>cat=="All"||(cat=="Saved"?S.fav.includes(i):d[0]==cat));
 $("dcount").textContent=list.length+(list.length==1?" dua":" duas");
 $("duas").innerHTML=list.length?list.map(([d,i])=>`<details class="dua"${list.length==1?" open":""}><summary><strong>${esc(d[1])}</strong></summary><p class="ar" lang="ar">${esc(d[2])}</p><p class="en">${esc(d[3])}</p><div class="da"><span class="sub">${esc(d[4])}</span><button class="star" data-cp="${i}" aria-label="Copy dua"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button><button class="star" data-fav="${i}" aria-pressed="${S.fav.includes(i)}" aria-label="Save dua">${STAR}</button></div></details>`).join(""):`<div class="empty">Tap the star on any dua to save it here.</div>`;
}

/* ---------- review ---------- */
const monday=n=>key(back(wkOff()+n*7));
function renderReview(){
 const off=wkOff(),days=off+1,wk=monday(0);
 const sum=(from,to,fn)=>{let t=0;for(let n=from;n<=to;n++)t+=fn(key(back(n)));return t};
 const pw=sum(0,off,sCount);
 $("rwk").textContent="From "+back(off).toLocaleDateString(undefined,{day:"numeric",month:"short"});
 renderYear();renderNums();renderQada();
 let best=0,bk=tk();for(let n=0;n<=off;n++){const f=frac(key(back(n)));if(f>best){best=f;bk=key(back(n))}}
 const bd=new Date(bk+"T12:00").toLocaleDateString(undefined,{weekday:"long"});
 const weak=S.habits.map(h=>{let sc=0,dn=0;for(let n=0;n<=off;n++){const k=key(back(n));if(sched(h,k)){sc++;if(day(k).h.includes(h.id))dn++}}return [h,dn,sc]}).filter(x=>x[2]).sort((a,b)=>a[1]/a[2]-b[1]/b[2])[0];
 const mp=PRAY.map((p,i)=>[p,sum(0,off,k=>day(k).s[i]?1:0)]).sort((a,b)=>a[1]-b[1])[0];
 const late=sum(0,off,k=>day(k).s.filter(v=>v==2).length);
 $("rins").innerHTML=[["Best day",bd+" · "+Math.round(best*100)+"%"],weak?["Needs attention",weak[0].name+" · "+weak[1]+"/"+weak[2]]:null,mp[1]<days?["Most missed prayer",mp[0]+" · "+mp[1]+"/"+days]:["Prayers","None missed this week"],pw?["Prayed on time",(pw-late)+" of "+pw]:null,].filter(Boolean).map(([a,b])=>`<div><span>${a}</span><strong>${esc(b)}</strong></div>`).join("");
 const lg=(S.rev[monday(1)]||{}).goal;
 $("lastgoal").innerHTML=lg?`<div class="goal"><small>Your goal for this week</small><strong>${esc(lg)}</strong></div>`:"";
 const r=S.rev[wk]||{};for(const f of ["good","imp","goal"]){const el=$("rv-"+f);if(document.activeElement!=el)el.value=r[f]||""}
  const N14=[13,12,11,10,9,8,7,6,5,4,3,2,1,0];
 const bar=(ds,name)=>{const sc=ds.filter(x=>x!=null).length,c=ds.filter(Boolean).length;
  return `<div class="hb"><strong>${esc(name)}</strong><span class="meta">${sc?Math.round(c/sc*100):0}%</span><div class="dots">${ds.map(x=>`<i class="${x==null?"o":x?"f":""}"></i>`).join("")}</div></div>`};
 $("sbars").innerHTML=PRAY.map((n,i)=>bar(N14.map(n=>!!day(key(back(n))).s[i]),n)).join("");
 // Counted from the first time each habit was done, so a new one isn't marked down for days before it existed
 $("hbars").innerHTML=S.habits.length?S.habits.map(h=>{
  const first=Object.keys(S.log).filter(k=>S.log[k].h.includes(h.id)).sort()[0];let of=0,did=0;
  for(let n=0;n<30;n++){const k=key(back(n)),on=day(k).h.includes(h.id);if(first&&k>=first&&(on||n&&sched(h,k))){of++;if(on)did++}}
  const p=of?Math.round(did/of*100):0;
  return `<div class="hbar"><span>${esc(h.name)}</span><span class="tr"><i style="width:${p}%"></i></span><b>${of?p+"%":"–"}</b></div>`}).join(""):`<div class="empty">No habits yet.</div>`;
 // mood chart
 const mv=N14.map(n=>day(key(back(n))).mo||0),got=mv.filter(Boolean);
 $("mchart").innerHTML=mv.map((m,i)=>`<i class="${m?"":"no"}" style="--j:${i};height:${m*20}%" title="${back(N14[i]).toLocaleDateString(undefined,{weekday:"short",day:"numeric"})}: ${m?MOODS[m-1]:"no check-in"}"></i>`).join("");
 $("mlab").innerHTML=N14.map(n=>`<span>${DAYS[(back(n).getDay()+6)%7][0]}</span>`).join("");
 $("mavg").textContent=got.length?"Mostly "+MOODS[Math.round(got.reduce((a,b)=>a+b,0)/got.length)-1].toLowerCase():"No check-ins yet";
 // journal
 const entries=Object.keys(S.log).filter(k=>S.log[k].j&&S.log[k].j.trim()).sort().reverse();
 $("jcount").textContent=entries.length+(entries.length==1?" entry":" entries");
 const je=k=>{const d=S.log[k];return `<div class="je"><div class="sub">${d.mo?face(d.mo):""}${new Date(k+"T12:00").toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}</div><p>${esc(d.j)}</p></div>`};
 $("jlist").innerHTML=entries.length?entries.slice(0,4).map(je).join("")+(entries.length>4?`<details><summary>Show ${entries.length-4} more</summary><div class="jl">${entries.slice(4).map(je).join("")}</div></details>`:""):`<div class="empty">Write a line under "How are you today?" and it will show here.</div>`;
 renderMs();
}
function renderMs(){
 const L=msList(),got=L.filter(m=>S.ms&&S.ms[m.id]).sort((a,b)=>(S.ms[b.id]>S.ms[a.id]?1:-1));
 $("mscount").textContent=got.length+" earned";
 $("msgot").innerHTML=got.length?got.map((m,j)=>`<figure style="--j:${j}" title="${esc(m.title)}">${badge(m)}${esc(m.short)}</figure>`).join(""):`<div class="empty" style="grid-column:1/-1">Keep a streak going for 3 days to earn your first badge.</div>`;
 const seen=new Set(),nx=L.filter(m=>!(S.ms&&S.ms[m.id])).sort((a,b)=>b.val/b.goal-a.val/a.goal).filter(m=>{const g=m.id.replace(/\d+$/,"");if(seen.has(g))return false;seen.add(g);return true}).slice(0,3);
 $("msnext").innerHTML=nx.map(m=>`<div class="nu">${badge(m,true)}<div>${esc(m.title)}<div class="meter"><i style="width:${Math.min(100,m.val/m.goal*100)}%"></i></div></div><span>${Math.floor(m.val).toLocaleString()} / ${m.goal.toLocaleString()}</span></div>`).join("");
}

/* The year as a tile pattern: one star per day, coloured by where it sits, so a finished year is one picture. */
const S8=(x,y,r)=>{let d="";for(let i=0;i<16;i++){const a=i*Math.PI/8,q=i%2?r*.7654:r;d+=(i?"L":"M")+(x+q*Math.sin(a)).toFixed(1)+" "+(y-q*Math.cos(a)).toFixed(1)}return d+"Z"};
const D4=(x,y,r)=>`M${x} ${y-r}L${x+r} ${y}L${x} ${y+r}L${x-r} ${y}Z`;
function renderYear(){
 const t=tk(),yr=Y.year(yearKey||t),{start,days}=ledger();$("ybox").hidden=!yr;if(!yr)return;
 const paths={},put=(c,d)=>paths[c]=(paths[c]||"")+d,on=new Set(),grid=Y.tiles(yr.days.length),n={kept:0,grace:0,missed:0};
 const over=yr.days.at(-1)<t;let here="";
 for(const {r,c,band,day:i} of grid){
  const x=c*16+8,y=r*16+8,k=i<0?null:yr.days[i],st=yearFull?"kept":k?days[k]:over?"kept":null;if(k&&n[st]!=null&&!yearFull)n[st]++;
  if(st=="kept"){put(band,S8(x,y,7.9));on.add(r*19+c)}else if(st=="grace")put("grace",S8(x,y,6.6));else if(st=="missed")put("missed",S8(x,y,7));else put(band+" off",S8(x,y,7.9));
  if(k==t&&!yearFull)here=S8(x,y,9.4);
 }
 // Small diamonds join four kept neighbours, so the pattern grows together as days fill in.
 for(let r=0;r<18;r++)for(let c=0;c<18;c++){const q=[r*19+c,r*19+c+1,r*19+c+19,r*19+c+20];if(!q.every(i=>on.has(i)))continue;const b=grid[q[0]].band,same=q.every(i=>grid[i].band==b);put(same?b:"gem",D4((c+1)*16,(r+1)*16,same?5:3.6))}
 $("ysvg").innerHTML=Object.entries(paths).map(([c,d])=>`<path class="${c}" d="${d}"/>`).join("")+(here?`<path class="here" d="${here}"/>`:"");
 const cur=Y.hijri(t),isNow=yr.y==cur.y;
 $("ym").innerHTML=yr.months.map((m,i)=>`<span class="${isNow&&i+1==cur.m?"n":""}" style="top:${(m.at/yr.days.length*94.5).toFixed(1)}%">${m.name}</span>`).join("");
 const past=n.kept+n.grace+n.missed;
 $("yt").textContent="Your "+yr.y;$("yline").textContent=yearFull?"A full year, every day kept":past?n.kept+" of "+past+" days kept"+(over?"":" so far"):"Your first tile fills when today is kept";
 const sw=(c,l)=>`<span><svg viewBox="0 0 16 16" aria-hidden="true"><path class="${c}" d="${S8(8,8,6.8)}"/></svg>${l}</span>`;
 $("ykey").innerHTML=sw("a","Kept")+sw("grace","Grace")+sw("missed","Missed")+sw("a off","Ahead");
 $("yfull").textContent=yearFull?"Back to my year":"See it finished";$("yfull").setAttribute("aria-pressed",yearFull);
 const pv=start&&start<yr.days[0];$("yprev").hidden=!pv;$("yprev").textContent="← "+(yr.y-1);$("ynext").hidden=isNow;$("ynext").textContent=yr.y+1+" →";
}
function renderNums(){
 const {start,days}=ledger(),t=tk(),run=Y.run(days,t),g=Y.graceLeft(days,t);let p=0,of=0;
 for(let n=1;n<=7;n++){const k=key(back(n));if(start&&k>=start&&!day(k).ex){of+=5;p+=sCount(k)}}
 $("nums").innerHTML=[[run,run==1?"day in a row":"days in a row"],[of?p+"/"+of:sCount(t)+"/5",of?"prayers, 7 days":"prayers today"],[g,g==1?"grace day left":"grace days left"]].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join("");
}
function renderQada(){
 const q=S.q,tot=q.reduce((a,b)=>a+b,0);
 $("qedit").textContent=qEdit?"Done":tot?"Edit":"Add";
 $("qada").innerHTML=qEdit?PRAY.map((p,i)=>`<label class="qr">${p}<input type="number" min="0" max="99999" step="1" inputmode="numeric" data-q="${i}" value="${q[i]||""}" placeholder="0"></label>`).join(""):
  tot?PRAY.map((p,i)=>q[i]?`<div class="qr"><span>${p}</span><b>${q[i].toLocaleString()}</b><button class="btn" data-made="${i}" aria-label="Made up one ${p}">Made one up</button></div>`:"").join(""):`<p class="sub">Nothing to make up, alhamdulillah.</p>`;
}

/* ---------- settings ---------- */
function renderSettings(){
 $("sw").innerHTML=PAL.map(([n,a,a2],i)=>`<button data-p="${i}" aria-pressed="${!S.custom&&S.pal==i}"><span class="orb" style="background:linear-gradient(135deg,${a} 50%,${a2} 50%)"></span>${n}</button>`).join("");
 $("cpick").value=S.custom||PAL[S.pal][1];
 for(const b of $("mode").children)b.setAttribute("aria-pressed",b.dataset.m==S.mode);
 const p=S.pt;
 $("smpl").hidden=!S.sample;
 $("ptcur").textContent=p?p.name+(p.auto?" (from your time zone)":""):"Not set";
 $("pmethod").innerHTML=Object.entries(METHODS).map(([k,m])=>`<option value="${k}"${p&&p.method==k?" selected":""}>${m[0]}</option>`).join("");
 $("pmethod").disabled=!p;$("ptcalc").textContent=p?METHODS[p.method][0]+(p.asr==2?", Hanafi Asr":""):"";
 for(const b of $("pasr").children)b.setAttribute("aria-pressed",!!p&&+b.dataset.a==p.asr);
}
function setPt(pt){S.pt=pt;lastNext=null;save();renderPrayer();renderToday();renderSettings();renderSetup()}

/* ---------- first-run setup ---------- */
const STARTERS=[{name:"Read Quran",g:1,u:"page",p:0},{name:"Morning adhkar",p:0},{name:"Gym",p:2,days:[0,2,4]},{name:"Walk",g:30,u:"minutes",p:1},{name:"Drink water",g:8,u:"glasses"},{name:"No phone in bed",p:4},{name:"Sleep before 11",p:4},{name:"Read a book",g:10,u:"pages",p:3}];
const picked=new Set();
function renderSetup(){
 const on=!!S.fresh,was=!$("setup").hidden;
 $("setup").hidden=!on;
 for(const el of [document.querySelector(".wrap"),document.querySelector("nav")])el.inert=on;
 if(!on)return;
 $("sucur").textContent=S.pt?S.pt.name+(S.pt.auto?" (from your time zone)":""):"Not set";
 for(const b of $("suhab").children)b.setAttribute("aria-pressed",picked.has(+b.dataset.st));
 if(!was)$("suh").focus();
}
$("suhab").innerHTML=STARTERS.map((h,i)=>`<button type="button" data-st="${i}">${h.name}${h.g||h.days?` <small>${amount(h)||daysLabel(h.days)}</small>`:""}</button>`).join("");
$("suhab").addEventListener("click",e=>{const b=e.target.closest("[data-st]");if(!b)return;const i=+b.dataset.st;picked.has(i)?picked.delete(i):picked.add(i);renderSetup()});
$("sugo").addEventListener("click",()=>{
 S.habits=[...picked].sort((a,b)=>a-b).map(i=>({id:"h"+(i+1),days:[0,1,2,3,4,5,6],...STARTERS[i]}));
 picked.clear();delete S.fresh;go("today");commit();toast("You're all set. Bismillah.");$("greet").focus();
});
$("surest").addEventListener("click",()=>$("bfile").click());

function render(){applyTheme();renderHeader();renderPrayer();renderToday();renderTasbih();renderDuas();if(!$("v-review").hidden)renderReview();if(!$("v-plan").hidden)renderPlan();renderSettings();renderSetup()}
function toast(msg,fn){clearTimeout(tt);$("tmsg").textContent=msg;undo=fn||null;$("tundo").hidden=!fn;$("toast").classList.add("show");tt=setTimeout(()=>$("toast").classList.remove("show"),4000)}
const commit=()=>{save();render();checkMs()};

/* ---------- events: today ---------- */
$("secs").addEventListener("click",e=>{
 const fold=e.target.closest("[data-fold]");
 if(fold){const i=fold.dataset.fold;unfolded[i]=!unfolded[i];renderToday();return}
 const inc=e.target.closest("[data-inc],[data-dec]");
 const s=e.target.closest("[data-s]"),b=e.target.closest("[data-h]")||(inc&&inc.closest(".hrow").querySelector("[data-h]"));if(!s&&!b)return;
 wake();const d=edit(tk());let on;
 // Leave a section open once it's been touched, so it doesn't fold away under the finger.
 if(s){const i=+s.dataset.s;unfolded[i]=true;on=d.s[i]=d.s[i]?0:S.pt&&Date.now()>prayEnds(i)?2:1}
 else{const id=b.dataset.h;unfolded[S.habits.find(h=>h.id==id)?.p]=true;const h=S.habits.find(h=>h.id==id),had=d.h.includes(id);
  if(inc){const n=Math.max(0,Math.min(h.g,soFar(h,d)+("inc" in inc.dataset?1:-1)));d.c={...d.c,[id]:n};on=n>=h.g;buzz(8)}else{on=!had;if(d.c)delete d.c[id]}
  d.h=d.h.filter(x=>x!=id);if(on)d.h.push(id)}
 commit();if(!on)return;
 const nb=$("secs").querySelector(s?`[data-s="${s.dataset.s}"]`:`[data-h="${CSS.escape(b.dataset.h)}"]`);
 nb.classList.add("pop");burst(nb.querySelector(".mk"));buzz(12);
 const p=s?+s.dataset.s:S.habits.find(h=>h.id==b.dataset.h).p,full=frac(tk())==1;
 pulse(p===undefined?[10]:s?[p*2,...(hList(tk()).some(h=>h.p===p)?[]:[p*2+1])]:[p*2+1],full);
 if(full)setTimeout(()=>burst($("star"),60,260,true),250);
 if(s){if(d.s.every(Boolean))toast("All five prayers done, alhamdulillah");else if(on==2)toast("Marked as prayed late. May Allah accept it.")}
});
$("ask").addEventListener("click",e=>{const b=e.target.closest("[data-ask]"),a=askDay();if(!b||!a)return;
 const old=JSON.stringify(S.log[a.k]||null),oq=[...S.q],d=edit(a.k),how=b.dataset.ask;d.v=d.v||[hCount(a.k),hTotal(a.k)];d.qk=1;
 if(how=="prayed")for(const i of a.left)d.s[i]=1;if(how=="excused")d.ex=1;if(how=="owe")for(const i of a.left)S.q[i]++;
 commit();toast({prayed:"Marked as prayed",owe:"Added to your make-up list in Progress",excused:"Marked as excused",skip:"Left as it is"}[how],()=>{const o=JSON.parse(old);if(o)S.log[a.k]=o;else delete S.log[a.k];S.q=oq;commit()});$("greet").focus({preventScroll:true})});

/* ---------- events: plan ---------- */
$("wk").addEventListener("click",e=>{const b=e.target.closest("[data-off]");if(!b)return;planOff=+b.dataset.off;renderPlan()});
$("habits").addEventListener("toggle",e=>{const d=e.target;if(d.open)openHabit=d.dataset.hid;else if(openHabit==d.dataset.hid)openHabit=null},true);
$("habits").addEventListener("click",e=>{
 const dy=e.target.closest("[data-day]");
 if(dy){const box=dy.closest("[data-hid]"),h=S.habits.find(h=>h.id==box.dataset.hid);if(!h)return;const i=+dy.dataset.day,cur=h.days||[0,1,2,3,4,5,6];
  if(cur.includes(i)&&cur.length==1){toast("Pick at least one day");return}
  h.days=cur.includes(i)?cur.filter(x=>x!=i):[...cur,i].sort();dy.setAttribute("aria-pressed",h.days.includes(i));habitSaved(box,h);return}
 const x=e.target.closest("[data-del]");
 if(x){const i=S.habits.findIndex(h=>h.id==x.dataset.del);if(i<0)return;const [gone]=S.habits.splice(i,1);openHabit=null;commit();toast("Removed "+gone.name,()=>{S.habits.splice(i,0,gone);commit()})}
});
function setAmount(h,g,u){g=Math.round(+g);if(g>=1){h.g=Math.min(9999,g);if(u.trim())h.u=u.trim();else delete h.u}else{delete h.g;delete h.u}}
function habitSaved(box,h){save();renderToday();box.querySelector("summary strong").textContent=h.name;box.querySelector("summary small").textContent=whenText(h)}
$("habits").addEventListener("change",e=>{const el=e.target,box=el.closest("[data-hid]"),h=box&&S.habits.find(h=>h.id==box.dataset.hid);if(!h)return;
 const f=n=>box.querySelector(`[data-f="${n}"]`).value;
 if(el.dataset.f=="p")setWhen(h,el.value);else if(el.dataset.f=="name"){if(!el.value.trim()){el.value=h.name;return}h.name=el.value.trim()}else setAmount(h,f("g"),f("u"));
 habitSaved(box,h)});
$("tadd").addEventListener("submit",e=>{e.preventDefault();const v=$("tname").value.trim();if(!v)return;const d=edit(planKey()),id="t"+Date.now().toString(36);
 d.t=[...(d.t||[]),{id,n:v,d:0}];$("tname").value="";commit();$("ptasks").querySelector(`[data-t="${id}"]`)?.classList.add("new")});
for(const box of document.querySelectorAll(".tl"))box.addEventListener("click",e=>{
 const b=e.target.closest("[data-t]");
 if(b){wake();const d=edit(b.dataset.k),x=(d.t||[]).find(x=>x.id==b.dataset.t);if(!x)return;x.d=x.d?0:1;commit();
  if(x.d){const nb=box.querySelector(`[data-t="${CSS.escape(x.id)}"]`);nb.classList.add("pop");burst(nb.querySelector(".tick"));buzz(12);if(d.t.every(y=>y.d))setTimeout(()=>burst(nb,40,200,true),200)}return}
 const del=e.target.closest("[data-tdel]");
 if(del){const k=del.dataset.k,d=edit(k),i=(d.t||[]).findIndex(x=>x.id==del.dataset.tdel);if(i<0)return;const [gone]=d.t.splice(i,1);commit();toast("Removed "+gone.n,()=>{edit(k).t.splice(i,0,gone);commit()})}
});
$("tcarry").addEventListener("click",()=>{const c=carryFrom();if(!c)return;const d=edit(tk()),old=edit(c.kk);
 d.t=[...(d.t||[]),...c.left.map((x,i)=>({id:"t"+Date.now().toString(36)+i,n:x.n,d:0,from:c.kk+"/"+x.id}))];
 old.t=old.t.map(x=>c.left.includes(x)?{...x,m:1}:x);commit();toast("Brought over "+c.left.length+(c.left.length==1?" task":" tasks"))});
const showAdd=on=>{adding=on;if(on){const st=prayState();$("hpr").innerHTML=whenOpts(st?st.cur.i:5)}renderPlan();(on?$("hname"):$("hnew2")).focus()};
$("hnew").addEventListener("click",()=>{go("plan");showAdd(true);$("hadd").scrollIntoView({block:"center"})});
$("hnew2").addEventListener("click",()=>showAdd(true));
$("hcancel").addEventListener("click",()=>showAdd(false));
$("hdays").addEventListener("click",e=>{const b=e.target.closest("[data-ad]");if(!b)return;const i=+b.dataset.ad;
 if(addDays.includes(i)&&addDays.length==1){toast("Pick at least one day");return}
 addDays=addDays.includes(i)?addDays.filter(x=>x!=i):[...addDays,i].sort();b.setAttribute("aria-pressed",addDays.includes(i))});
$("hadd").addEventListener("submit",e=>{e.preventDefault();const v=$("hname").value.trim();if(!v)return;const id="h"+Date.now().toString(36);
 const h={id,name:v,days:addDays.slice()};setWhen(h,$("hpr").value);setAmount(h,$("hg").value,$("hu").value);S.habits.push(h);adding=false;const lbl=daysLabel(addDays);addDays=[0,1,2,3,4,5,6];for(const i of ["hname","hg","hu"])$(i).value="";commit();
 $("hnew2").focus();toast("Added "+v+(lbl?" · "+lbl:""))});
$("moods").addEventListener("click",e=>{const b=e.target.closest("[data-mo]");if(!b)return;const d=edit(tk()),v=+b.dataset.mo;d.mo=d.mo==v?0:v;save();renderMood();
 const nb=$("moods").querySelector(`[data-mo="${v}"]`);if(d.mo){burst(nb,12,50);buzz(10)}renderReview()});
let js;
$("jtext").addEventListener("input",e=>{edit(tk()).j=e.target.value;save();$("jsaved").classList.add("on");clearTimeout(js);js=setTimeout(()=>{$("jsaved").classList.remove("on");renderReview();checkMs()},1500)});
$("vnext").addEventListener("click",()=>{const k=tk();S.vo={[k]:(S.vo[k]||0)+1};save();renderVerse(true)});
$("vcopy").addEventListener("click",()=>copy($("var").textContent+"\n\n"+$("ven").textContent+"\n— "+$("vref").textContent,"Verse copied"));
function copy(t,ok){try{navigator.clipboard.writeText(t).then(()=>toast(ok),()=>toast("Copy isn't allowed here"))}catch(e){toast("Copy isn't allowed here")}}
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(!g)return;go(g.dataset.go);const f=g.dataset.focus;if(f)setTimeout(()=>$(f)?.focus(),350)});

/* ---------- events: dhikr ---------- */
$("bead").addEventListener("click",tap);
$("tmodes").addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(!b)return;const m=b.dataset.m;S.tb.m=m=="after"?m:+m;S.tb.i=0;S.tb.n=0;save();renderTasbih()});
$("ttarget").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;S.tb.t=+b.dataset.t;S.tb.n=Math.min(S.tb.n,S.tb.t-1);save();renderTasbih()});
$("treset").addEventListener("click",()=>{S.tb.n=0;S.tb.i=0;save();renderTasbih()});
document.addEventListener("keydown",e=>{if(e.code=="Space"&&!$("v-dhikr").hidden&&$("ov").hidden&&!/INPUT|TEXTAREA|BUTTON|SELECT/.test(document.activeElement.tagName)){e.preventDefault();tap()}});
$("dcats").addEventListener("click",e=>{const b=e.target.closest("[data-c]");if(!b)return;cat=b.dataset.c;renderDuas()});
$("duas").addEventListener("click",e=>{
 const f=e.target.closest("[data-fav]");if(f){const i=+f.dataset.fav,on=S.fav.includes(i);S.fav=on?S.fav.filter(x=>x!=i):[...S.fav,i];save();
  if(cat=="Saved")renderDuas();else{f.setAttribute("aria-pressed",!on);if(!on)burst(f,10,34)}toast(on?"Removed from saved":"Saved");return}
 const c=e.target.closest("[data-cp]");if(c){const d=DUAS[+c.dataset.cp];copy(d[2]+"\n\n"+d[3]+"\n— "+d[4],"Dua copied")}});

/* ---------- events: progress ---------- */
$("yfull").addEventListener("click",()=>{yearFull=!yearFull;renderYear()});
$("yprev").addEventListener("click",()=>{yearKey=Y.add(Y.year(yearKey||tk()).days[0],-1);renderYear()});
$("ynext").addEventListener("click",()=>{yearKey=Y.add(Y.year(yearKey||tk()).days.at(-1),1);renderYear()});
$("qedit").addEventListener("click",()=>{qEdit=!qEdit;renderQada()});
$("qada").addEventListener("change",e=>{const i=e.target.dataset.q;if(i==null)return;S.q[i]=Math.max(0,Math.min(99999,Math.round(+e.target.value)||0));save()});
$("qada").addEventListener("click",e=>{const b=e.target.closest("[data-made]");if(!b)return;const i=+b.dataset.made;S.q[i]--;save();renderQada();($("qada").querySelector(`[data-made="${i}"]`)||$("qedit")).focus();buzz(12);toast("Made up one "+PRAY[i]+". May Allah accept it.",()=>{S.q[i]++;save();renderQada()})});
let st2;
for(const f of ["good","imp","goal"])$("rv-"+f).addEventListener("input",e=>{const wk=monday(0);S.rev[wk]=S.rev[wk]||{};S.rev[wk][f]=e.target.value;save();$("rsaved").classList.add("on");clearTimeout(st2);st2=setTimeout(()=>$("rsaved").classList.remove("on"),1200)});

/* ---------- events: settings ---------- */
function cityPicker(input,results,geo){
 const inp=$(input),res=$(results),btn=$(geo);
 inp.addEventListener("input",()=>{const q=inp.value.trim().toLowerCase();
  const hits=q?CITIES.map((c,i)=>[c,i]).filter(([c])=>(c[0]+" "+c[1]).toLowerCase().includes(q)).sort((a,b)=>(b[0][0].toLowerCase().startsWith(q))-(a[0][0].toLowerCase().startsWith(q))).slice(0,8):[];
  res.innerHTML=q&&!hits.length?`<div class="empty">No match. Try a nearby big city, or use your location.</div>`:hits.map(([c,i])=>`<button type="button" data-ci="${i}">${esc(c[0])}<span>${esc(c[1])}</span></button>`).join("")});
 res.addEventListener("click",e=>{const b=e.target.closest("[data-ci]");if(!b)return;const c=CITIES[+b.dataset.ci];setPt(cityPt(c));inp.value="";res.innerHTML="";inp.focus();if(!S.fresh)toast("Prayer times set for "+c[0])});
 btn.addEventListener("click",()=>{
  const done=()=>btn.textContent="Use my location",fail=()=>{done();toast("Location isn't available here. Search for your city instead.")};
  try{if(!navigator.geolocation)return fail();btn.textContent="Locating…";
   navigator.geolocation.getCurrentPosition(p=>{done();const lat=Math.round(p.coords.latitude*100)/100,lng=Math.round(p.coords.longitude*100)/100;
    setPt({name:"My location",lat,lng,tz:devTz,method:defMethod(devTz),asr:defAsr(devTz),auto:false});if(!S.fresh)toast("Prayer times set for your location")},fail,{timeout:10000,maximumAge:36e5})}catch(e){fail()}});
}
cityPicker("csearch","cres","geo");
cityPicker("sucity","sures","sugeo");
$("pmethod").addEventListener("change",e=>{if(!S.pt)return;S.pt.method=e.target.value;setPt(S.pt)});
$("pasr").addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||!S.pt)return;S.pt.asr=+b.dataset.a;setPt(S.pt)});
$("sw").addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(!b)return;S.pal=+b.dataset.p;S.custom=null;commit();burst($("sw").querySelector(`[data-p="${b.dataset.p}"] .orb`),14,50)});
$("cpick").addEventListener("input",e=>{S.custom=e.target.value;save();applyTheme();renderSettings()});
$("mode").addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(!b)return;S.mode=b.dataset.m;commit()});
$("clrs").addEventListener("click",()=>{if(!S.sample){toast("No sample history left");return}const old=JSON.stringify(S.log),oms=JSON.stringify(S.ms);for(const k in S.log)if(S.log[k].x)delete S.log[k];S.sample=false;S.ms=null;checkMs(true);save();render();toast("Sample history cleared",()=>{S.log=JSON.parse(old);S.ms=JSON.parse(oms);S.sample=true;save();render()})});
let armed=false;
$("reset").addEventListener("click",()=>{if(!armed){armed=true;$("reset").textContent="Tap again to confirm";setTimeout(()=>{armed=false;$("reset").textContent="Reset all"},3000);return}
 armed=false;$("reset").textContent="Reset all";const old=JSON.stringify(S);S=Object.assign({},S,{habits:[],log:{},sample:false,vo:{},fav:[],rev:{},ms:{},q:[0,0,0,0,0],tb:{m:"after",i:0,n:0,t:33}});save();render();toast("Everything reset",()=>{S=JSON.parse(old);save();render()})});
$("bexp").addEventListener("click",()=>{
 const url=URL.createObjectURL(new Blob([BB_BACKUP.pack(S)],{type:"application/json"})),a=document.createElement("a");
 a.href=url;a.download="bebetter-backup-"+tk()+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
});
$("bimp").addEventListener("click",()=>$("bfile").click());
$("bfile").addEventListener("change",async e=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 let data;
 try{data=BB_BACKUP.unpack(await file.text(),{methods:Object.keys(METHODS),phrases:PH.length,duas:DUAS.length,palettes:PAL.length})}
 catch(err){toast(err.name=="BackupError"?err.message:"Couldn't read that file");return}
 const old=JSON.stringify(S),swap=j=>{norm(j);lastNext=null;checkMs(true);save();render()};
 swap(data);toast("Backup restored",()=>swap(JSON.parse(old)));
});
$("tundo").addEventListener("click",()=>{if(undo)undo();undo=null;$("toast").classList.remove("show")});
$("ovx").addEventListener("click",()=>{msq.shift();if(msq.length)showMs();else $("ov").hidden=true});
$("ov").addEventListener("click",e=>{if(e.target==$("ov"))$("ovx").click()});
document.addEventListener("keydown",e=>{if(e.key!="Escape")return;if(!$("ov").hidden)$("ovx").click()});

/* ---------- navigation ---------- */
// Plays a screen's entrance once. The class comes off again so later redraws don't replay it.
let entering;
function enter(view){
 if(RM)return;clearTimeout(entering);document.querySelectorAll(".view.enter").forEach(v=>v.classList.remove("enter"));
 [...view.querySelectorAll(".ps,.sec,.nums,.wk,.one")].filter(e=>e.offsetParent).forEach((e,i)=>e.style.setProperty("--i",Math.min(i,8)));
 view.classList.add("enter");entering=setTimeout(()=>view.classList.remove("enter"),1100);
 if(view.id=="v-review")for(const b of $("nums").querySelectorAll("b"))countUp(b);
}
function countUp(b){
 const end=b.textContent,n=parseInt(end);if(!n)return;const rest=end.slice(String(n).length),t0=performance.now();
 const step=t=>{const f=Math.min(1,Math.max(0,(t-t0)/700));b.textContent=Math.round(n*(1-(1-f)**3))+rest;if(f<1)requestAnimationFrame(step)};step(t0);
}
const navb=[...document.querySelectorAll("nav button")];
// Moves the glass lens to a tab. The slide is a CSS transition, so a quick second tap redirects it smoothly.
let lensAt=0;
function slideLens(i){
 if(i<0||i==lensAt)return;const far=Math.min(3,Math.abs(i-lensAt));lensAt=i;$("lens").style.setProperty("--tab",i);
 if(!RM)$("lens").firstElementChild.animate([{transform:"scale(1)"},{transform:`scale(${1.08+far*.07},.9)`,offset:.35},{transform:"scale(.97,1.03)",offset:.75},{transform:"scale(1)"}],{duration:460,easing:"ease-out"});
}
function go(v){
 if(!$("v-"+v))return;let shown;
 slideLens(navb.findIndex(x=>x.dataset.v==v));
 for(const x of navb)x.dataset.v==v?x.setAttribute("aria-current","page"):x.removeAttribute("aria-current");
 for(const s of document.querySelectorAll(".view")){const on=s.id=="v-"+v;if(on&&s.hidden){s.hidden=false;shown=s}else if(!on)s.hidden=true}
 if(v=="review")renderReview();if(v=="plan")renderPlan();if(v=="today")renderToday();if(shown)enter(shown);window.scrollTo({top:0,behavior:RM?"auto":"smooth"});
}
for(const b of navb)b.addEventListener("click",()=>go(b.dataset.v));

let lastDay=tk();
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;if(tk()!=lastDay){lastDay=tk();unfolded={};planOff=0;render()}ptTick(true)});
render();
document.documentElement.classList.remove("boot");
if(document.documentElement.classList.contains("intro")){
 // A tap skips the opening.
 const end=()=>document.documentElement.classList.remove("intro"),sp=$("splash");
 sp.addEventListener("click",end);
 sp.addEventListener("animationend",e=>{if(e.animationName=="gone"){sp.style.display="none";setTimeout(end,900)}}); // the star is still opening
}
checkMs(true);
/* Cloud sync: on claude.ai, keeps data in the signed-in person's private db space.
   One doc for settings ("core") and one per day ("d-YYYY-MM-DD"). Elsewhere, localStorage only. */
var cdb=null,ccol=null,cready=false,ctimer=null,cbusy=false,cagain=false,csent={};
function cloudSave(){if(!cready)return;clearTimeout(ctimer);ctimer=setTimeout(cloudFlush,700)}
async function cloudFlush(){
 if(cbusy){cagain=true;return}cbusy=true;
 try{
  const want={};const core=Object.assign({},S);delete core.log;want.core=JSON.stringify(core);
  for(const d in S.log)want["d-"+d]=JSON.stringify(S.log[d]);
  for(const id in want)if(csent[id]!==want[id]){await ccol.doc(id).set({v:want[id],t:Date.now()});csent[id]=want[id]}
  for(const id in csent)if(!(id in want)){await ccol.doc(id).delete();delete csent[id]}
  syncNote("ok");
 }catch(e){syncNote("err")}
 cbusy=false;if(cagain){cagain=false;cloudFlush()}}
function syncNote(st){const el=$("syncst");if(!el)return;
 el.textContent=st=="ok"?"Saved to your Claude account, so it stays between visits and shows on any device you sign in on.":st=="wait"?"Connecting to your Claude account…":st=="err"?"Couldn't reach your Claude account just now. Changes are kept on this device and will sync on your next change.":"Everything is saved on this device, in this browser."}
async function cloudInit(){
 if(!window.claude||!claude.use)return;
 const [db,user]=await Promise.all([claude.use("db"),claude.use("user")]);
 if(!db||!user)return;
 syncNote("wait");
 let id;try{id=await user.id()}catch(e){syncNote("err");return}
 if(!id){syncNote();return}
 cdb=db;ccol=db.collection("data/users/"+id);
 let done=false,unsub=null;
 const lt=setTimeout(()=>{if(!done)syncNote("err")},10000);
 const take=snap=>{
  if(done||snap.metadata&&snap.metadata.fromCache)return;
  done=true;clearTimeout(lt);if(typeof unsub=="function")unsub();
  const docs={};snap.docs.forEach(d=>{const x=d.data();if(x&&typeof x.v=="string"){docs[d.id]=x.v;csent[d.id]=x.v}});
  if(docs.core){
   try{const j=JSON.parse(docs.core);j.log={};for(const k in docs)if(k.startsWith("d-"))j.log[k.slice(2)]=JSON.parse(docs[k]);
    norm(j);
    try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}render()}catch(e){}
   cready=true;syncNote("ok");
  }else{cready=true;syncNote("ok")}
 };
 try{unsub=ccol.onSnapshot(take,()=>{clearTimeout(lt);syncNote("err")})}catch(e){clearTimeout(lt);syncNote("err")}
}
cloudInit();
setInterval(()=>ptTick(false),1000);
}
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
