/* Haushaltsplan – App-Logik */
{
const KEY='haushaltsplan.v1',ZKEY='haushaltsplan.zoom';
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const MS=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const RH={einmalig:'einmalig',monatlich:'monatlich',quartal:'alle 3 Monate',halbjahr:'alle 6 Monate',jahr:'jährlich'};
const STEP={einmalig:0,monatlich:1,quartal:3,halbjahr:6,jahr:12};
const eur=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const eur0=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const now=new Date();let Y=now.getFullYear(),M=now.getMonth(),YY=Y;
const todayStr=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const signed=v=>(v>0?'+':v<0?'−':'±')+eur.format(Math.abs(v));
const money=v=>(v<0?'−':'')+eur.format(Math.abs(v));
const fmtDate=s=>{const [y,m,d]=String(s||'').split('-');return d?`${d}.${m}.${y}`:''};
const parseD=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,(m||1)-1,d||1):null};
const daysBetween=(a,b)=>Math.round((b-a)/864e5);
function parseAmount(v){
  if(typeof v==='number')return v;let s=String(v??'').replace(/[€\s]/g,'').replace(/EUR/i,'');
  if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
  else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  return parseFloat(s);
}
let clock=0;const ts=()=>{const t=Math.max(Date.now(),clock+1);clock=t;return t};

/* ---------- Datenmodell ---------- */
// items: Einnahmen/Ausgaben, spends: Einkäufe zu Budgets, goals: Sparziele
// del: Löschmarken (id→Zeit), done: Haken je Monat (±Zeit), over: Betrag nur für einen Monat, cfg: Einstellungen
function norm(d){
  if(!d||!Array.isArray(d.items))return null;
  const o={v:2,sample:!!d.sample};
  o.items=d.items.map(i=>({...i,u:i.u||0}));
  o.spends=(Array.isArray(d.spends)?d.spends:[]).map(i=>({...i,u:i.u||0}));
  o.goals=(Array.isArray(d.goals)?d.goals:[]).map(i=>({...i,u:i.u||0}));
  o.del={...(d.del||{})};o.over={...(d.over||{})};
  o.done={};for(const [k,v] of Object.entries(d.done||{}))o.done[k]=v===true?1:(+v||0);
  o.cfg=d.cfg?{...d.cfg}:{design:d.design||null,showOpen:d.showOpen!==false,konto:null,u:0};
  if(o.cfg.showOpen===undefined)o.cfg.showOpen=true;
  return o;
}
const empty=()=>norm({sample:false,items:[]});
function sample(){
  const y=now.getFullYear(),d=(m,day=1,yy=y)=>`${yy}-${pad(m)}-${pad(day)}`;
  const r=(typ,name,kat,betrag,rhythmus,datum,x={})=>({id:uid(),typ,name,kat,betrag,rhythmus,datum,bis:'',notiz:'',u:1,...x});
  const leb=r('aus','Lebensmittel','Lebensmittel',520,'monatlich',d(1),{budget:true});
  const cur=`${y}-${pad(now.getMonth()+1)}`,td=now.getDate();
  const sp=(day,betrag,notiz)=>({id:uid(),item:leb.id,datum:`${cur}-${pad(Math.min(day,td))}`,betrag,notiz,u:1});
  return norm({sample:true,items:[
    r('ein','Gehalt','Arbeit',3250,'monatlich',d(1)),r('ein','Kindergeld','Familie',255,'monatlich',d(1)),
    r('ein','Weihnachtsgeld','Arbeit',1400,'einmalig',d(11,28)),
    r('aus','Miete (warm)','Wohnen',980,'monatlich',d(1)),r('aus','Strom','Energie',95,'monatlich',d(1)),
    r('aus','Gas','Energie',120,'monatlich',d(1)),r('aus','Internet & Telefon','Kommunikation',45,'monatlich',d(1),{ende:d(3,31,y+1),frist:3}),
    r('aus','Handyvertrag','Kommunikation',25,'monatlich',d(1),{ende:d(6,30,y+1),frist:1}),r('aus','Rundfunkbeitrag','Kommunikation',55.08,'quartal',d(1,15)),
    r('aus','Kfz-Versicherung','Versicherungen',240,'halbjahr',d(1)),r('aus','Hausratversicherung','Versicherungen',85,'jahr',d(3)),
    r('aus','Haftpflicht','Versicherungen',65,'jahr',d(4)),leb,
    r('aus','Tanken','Auto',160,'monatlich',d(1),{budget:true}),r('aus','Kfz-Steuer','Auto',140,'jahr',d(6)),
    r('aus','Streaming','Freizeit',18,'monatlich',d(1)),r('aus','Sparplan','Sparen',200,'monatlich',d(1)),
    r('aus','Autoreparatur','Auto',410,'einmalig',d(10,14)),r('aus','Urlaub','Freizeit',1200,'einmalig',d(8,2)),
    r('aus','Weihnachtsgeschenke','Freizeit',300,'einmalig',d(12,10))],
    spends:[sp(2,86.4,'Wocheneinkauf'),sp(5,23.9,'Bäcker & Markt'),sp(9,112.35,'Großeinkauf'),sp(12,41.2,'Drogerie')],
    goals:[{id:uid(),name:'Urlaub nächstes Jahr',ziel:2000,stand:800,bis:`${y+1}-07`,u:1},{id:uid(),name:'Notgroschen',ziel:3000,stand:2150,bis:'',u:1}],
    cfg:{design:null,showOpen:true,konto:{betrag:1850,monat:cur},u:0}});
}
// Zusammenführen zweier Stände (z. B. zwei Geräte gleichzeitig): je Eintrag gewinnt die neueste Änderung
function mergeArr(a,b,del){const m=new Map();for(const x of [...(a||[]),...(b||[])]){const o=m.get(x.id);if(!o||(x.u||0)>(o.u||0))m.set(x.id,x)}return [...m.values()].filter(x=>!(del[x.id]>(x.u||0)))}
function merge(A,B){
  if(!B)return A;if(!A)return B;
  const del={...A.del};for(const [k,v] of Object.entries(B.del||{}))if(!(del[k]>=v))del[k]=v;
  const done={...A.done};for(const [k,v] of Object.entries(B.done||{}))if(!(Math.abs(done[k]||0)>=Math.abs(v)))done[k]=v;
  const over={...A.over};for(const [k,v] of Object.entries(B.over||{}))if(!over[k]||(over[k].t||0)<(v.t||0))over[k]=v;
  const cfg=(B.cfg&&(B.cfg.u||0)>(A.cfg.u||0))?B.cfg:A.cfg;
  return {v:2,sample:A.sample&&B.sample,items:mergeArr(A.items,B.items,del),spends:mergeArr(A.spends,B.spends,del),goals:mergeArr(A.goals,B.goals,del),del,done,over,cfg};
}
function canon(x){if(Array.isArray(x)){const a=x.map(canon);return x.length&&x[0]&&x[0].id?a.sort((p,q)=>p.id<q.id?-1:1):a}
  if(x&&typeof x==='object'){const o={};for(const k of Object.keys(x).sort())o[k]=canon(x[k]);return o}return x}
const same=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const touch=o=>{o.u=ts();return o};
function removeRec(kind,id){const a=S[kind],i=a.findIndex(x=>x.id===id);if(i<0)return null;const [r]=a.splice(i,1);S.del[id]=ts();return r}
function restoreRec(kind,r){S[kind].push(touch(r))}
function setCfg(k,v){S.cfg={...S.cfg,[k]:v,u:ts()}}
function replaceAll(n){ // komplette Daten ersetzen (Sicherung, Import, Rückgängig) – auch auf anderen Geräten
  for(const k of ['items','spends','goals'])for(const r of S[k])S.del[r.id]=ts();
  const t=ts()+1;clock=t;
  for(const k of ['items','spends','goals'])S[k]=(n[k]||[]).map(r=>({...r,u:t}));
  for(const k of Object.keys(S.done))S.done[k]=-t;for(const [k,v] of Object.entries(n.done||{}))if(v>0)S.done[k]=t;
  for(const k of Object.keys(S.over))S.over[k]={v:null,t};for(const [k,v] of Object.entries(n.over||{}))if(v&&v.v!=null)S.over[k]={v:v.v,t};
  S.cfg={...S.cfg,...(n.cfg||{}),u:t};S.sample=!!n.sample&&S.sample;
}
const snapshot=()=>JSON.parse(JSON.stringify(S));

/* ---------- Rechnen ---------- */
function occurs(it,y,m){
  const [y0,m0]=String(it.datum||'').split('-').map(Number);if(!y0)return false;
  const diff=(y-y0)*12+(m-(m0-1));if(diff<0)return false;
  if(it.bis){const [by,bm]=it.bis.split('-').map(Number);if(by&&(y-by)*12+(m-(bm-1))>0)return false}
  const s=STEP[it.rhythmus]??0;return s===0?diff===0:diff%s===0;
}
const dkey=(id,y,m)=>`${id}|${y}-${pad(m+1)}`;
const ym=(y,m)=>`${y}-${pad(m+1)}`;
const isDone=(id,y,m)=>(S.done[dkey(id,y,m)]||0)>0;
const isPast=(y,m)=>y<now.getFullYear()||(y===now.getFullYear()&&m<now.getMonth());
const isNow=(y,m)=>y===now.getFullYear()&&m===now.getMonth();
function plan(it,y,m){const o=S.over[dkey(it.id,y,m)];return o&&o.v!=null?+o.v:+it.betrag||0}
const overridden=(it,y,m)=>{const o=S.over[dkey(it.id,y,m)];return !!(o&&o.v!=null)};
function spent(it,y,m){const p=ym(y,m);return S.spends.reduce((a,s)=>a+(s.item===it.id&&String(s.datum).slice(0,7)===p?+s.betrag||0:0),0)}
function amt(it,y,m){const p=plan(it,y,m);if(!it.budget)return p;const sp=spent(it,y,m);return isPast(y,m)?(sp||p):Math.max(p,sp)}
const monthItems=(y,m)=>S.items.filter(it=>occurs(it,y,m));
const sumT=(L,t,y,m)=>L.reduce((a,it)=>a+(it.typ===t?amt(it,y,m):0),0);
const perMonth=it=>STEP[it.rhythmus]?it.betrag/STEP[it.rhythmus]:0;
const monthSaldo=(y,m)=>{const L=monthItems(y,m);return sumT(L,'ein',y,m)-sumT(L,'aus',y,m)};
function startBalance(y,m){ // Kontostand am Monatsanfang = Startwert + Übertrag aller Monate dazwischen
  const k=S.cfg.konto;if(!k||!k.monat)return null;const [ky,km]=k.monat.split('-').map(Number);
  const diff=(y-ky)*12+(m-(km-1));if(diff<0||diff>1200)return null;
  let b=+k.betrag||0,yy=ky,mm=km-1;for(let i=0;i<diff;i++){b+=monthSaldo(yy,mm);if(++mm>11){mm=0;yy++}}return b;
}
const dueDay=it=>+String(it.datum||'').slice(8,10)||1;
function deadline(it){const e=parseD(it.ende);if(!e)return null;const d=new Date(e.getFullYear(),e.getMonth()-(+it.frist||0),1),last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(e.getDate(),last));return d}

/* ---------- Login & Speicherung (Firebase) ---------- */
const CFG=window.HP_CONFIG||{},FB=CFG.firebase||{};
const configured=!!(FB.apiKey&&FB.projectId&&!/DEIN/i.test(FB.apiKey+FB.projectId));
let auth=null,db=null;
if(configured&&window.firebase){try{firebase.initializeApp(FB);auth=firebase.auth();db=firebase.firestore();auth.languageCode='de'}catch(e){console.error(e)}}
const signupOn=CFG.allowSignup!==false;
let S=empty(),user=null,planId=null,planMeta=null,unsub=null,dirty=false,pushT=null,pushing=false,localRev=0;
const cacheKey=()=>KEY+(user?':'+user.uid+':'+planId:'');
function cache(){try{localStorage.setItem(cacheKey(),JSON.stringify(S))}catch(e){}}
function readCache(){try{return norm(JSON.parse(localStorage.getItem(cacheKey())||'null'))}catch(e){return null}}
function warn(t){const w=$('#warn');w.textContent=t||'';w.style.display=t?'block':'none'}
function setSync(st){const el=$('#sync');if(!el)return;el.className='sync'+(st==='err'?' bad':'');
  el.textContent=st==='ok'?(planMeta&&(planMeta.members||[]).length>1?'Gespeichert · gemeinsam':'Gespeichert'):st==='busy'?'Speichert …':st==='err'?'Nicht gespeichert – keine Verbindung':''}
const SV=()=>firebase.firestore.FieldValue.serverTimestamp();
const planRef=(id=planId)=>db.collection('plans').doc(id);
const userRef=()=>db.collection('users').doc(user.uid);
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);
const parsePlan=data=>{try{return norm(JSON.parse(data&&data.json||'null'))}catch(e){return null}};
const myMail=()=>String(user&&user.email||'').toLowerCase();
function save(){
  localRev++;cache();
  if(!db||!user||!planId)return;dirty=true;setSync('busy');clearTimeout(pushT);pushT=setTimeout(push,500);
}
async function push(){
  if(!db||!user||!planId)return;
  if(pushing){clearTimeout(pushT);pushT=setTimeout(push,400);return}
  pushing=true;const rev=localRev,pid=planId;
  try{
    const merged=await withTimeout(db.runTransaction(async tx=>{
      const ref=planRef(pid),snap=await tx.get(ref);let m=S;
      if(snap.exists){const r=parsePlan(snap.data());if(r)m=merge(S,r);tx.update(ref,{json:JSON.stringify(m),updatedAt:SV()})}
      else if(pid===user.uid)tx.set(ref,{json:JSON.stringify(m),updatedAt:SV(),members:[user.uid],memberEmails:[myMail()],invites:[]});
      else throw Object.assign(new Error('plan-missing'),{code:'permission-denied'});
      return m;
    }),15000);
    if(pid!==planId)return;
    if(localRev===rev){const ch=!same(S,merged);S=merged;dirty=false;setSync('ok');warn('');cache();if(ch)renderAll()}
    else{S=merge(S,merged);clearTimeout(pushT);pushT=setTimeout(push,300)}
  }catch(e){
    if(e&&e.code==='permission-denied'&&pid!==user.uid){planLost();return}
    setSync('err');clearTimeout(pushT);pushT=setTimeout(push,8000);
  }finally{pushing=false}
}
function listen(){
  if(unsub){unsub();unsub=null}if(!db||!planId)return;
  unsub=planRef().onSnapshot(snap=>{
    if(!snap.exists||snap.metadata.hasPendingWrites)return;
    planMeta=snap.data();renderShare();
    const r=parsePlan(planMeta);if(!r)return;
    const m=merge(S,r),changed=!same(m,S),needPush=!same(m,r);
    S=m;if(changed){cache();renderAll()}
    if(needPush&&!pushing&&!dirty)save();
  },err=>{if(err&&err.code==='permission-denied'&&planId!==user.uid)planLost()});
}
window.addEventListener('online',()=>{if(dirty)push()});
window.addEventListener('beforeunload',e=>{if(dirty){push();e.preventDefault();e.returnValue=''}});

/* ---------- Monat ---------- */
function renderMonth(){
  $('#mTitle').textContent=`${MON[M]} ${Y}`;
  const L=monthItems(Y,M),ein=sumT(L,'ein',Y,M),aus=sumT(L,'aus',Y,M),sal=ein-aus;
  const py=M?Y:Y-1,pm=M?M-1:11,P=monthItems(py,pm),pe=sumT(P,'ein',py,pm),pa=sumT(P,'aus',py,pm);
  const k=$('#kSal');k.textContent=money(sal);k.classList.toggle('neg',sal<0);
  $('#kSalD').textContent=sal<0?'Mehr ausgegeben als eingenommen':(P.length?`${signed(sal-(pe-pa))} im Vergleich zu ${MON[pm]}`:'');
  $('#kIn').textContent=eur.format(ein);$('#kOut').textContent=eur.format(aus);
  $('#kInD').textContent=P.length?`${signed(ein-pe)} zum Vormonat`:'';$('#kOutD').textContent=P.length?`${signed(aus-pa)} zum Vormonat`:'';
  const share=ein>0?aus/ein:(aus>0?1:0);
  $('#meter i').style.width=Math.min(100,share*100).toFixed(1)+'%';
  $('#meterTxt').textContent=ein>0?(aus>ein?`Die Ausgaben sind ${eur.format(aus-ein)} höher als die Einnahmen.`:`${Math.round(share*100)} % der Einnahmen sind verplant – ${Math.round((1-share)*100)} % bleiben übrig.`):(aus>0?'Noch keine Einnahmen in diesem Monat eingetragen.':'Für diesen Monat ist noch nichts eingetragen.');
  renderKonto(L,sal);renderVertraege();renderOpen(L);renderBudgets(L);
  // Tabelle
  const q=$('#mQ').value.trim().toLowerCase();
  const rows=L.filter(it=>!q||(it.name+' '+it.kat+' '+(it.notiz||'')).toLowerCase().includes(q))
    .sort((a,b)=>a.typ===b.typ?amt(b,Y,M)-amt(a,Y,M):(a.typ==='ein'?-1:1));
  const tick=L.filter(it=>!it.budget),nDone=tick.filter(it=>isDone(it.id,Y,M)).length;
  $('#mListT').textContent=L.length?`Posten im ${MON[M]} (${nDone} von ${tick.length} erledigt)`:`Posten im ${MON[M]}`;
  $('#mTab').innerHTML=rows.length?`<thead><tr><th>Erledigt</th><th>Wofür</th><th>Kategorie</th><th>Wie oft</th><th class="num">Betrag</th></tr></thead><tbody>`+
    rows.map(it=>{const dn=isDone(it.id,Y,M),a=amt(it,Y,M),ov=overridden(it,Y,M);
      const first=it.budget?`<td><span class="tag bud">Budget</span></td>`:`<td><input type="checkbox" class="chk" data-done="${esc(it.id)}" ${dn?'checked':''} aria-label="${esc(it.name)} erledigt"></td>`;
      const sub=it.budget?`<span class="nt">${esc(eur.format(spent(it,Y,M)))} von ${esc(eur.format(plan(it,Y,M)))} ausgegeben</span>`:ov?`<span class="nt">nur diesen Monat geändert (sonst ${esc(eur.format(it.betrag))})</span>`:it.notiz?`<span class="nt">${esc(it.notiz)}</span>`:'';
      return `<tr class="row${dn?' done':''}" data-id="${esc(it.id)}">${first}
      <td><span class="nm">${esc(it.name)}</span>${sub}</td>
      <td><span class="tag">${esc(it.kat||'–')}</span></td><td>${esc(RH[it.rhythmus]||'')}</td>
      <td class="num ${it.typ==='ein'?'amt-in':'amt-out'}">${it.typ==='ein'?'+':'−'}${esc(eur.format(a))}</td></tr>`}).join('')+'</tbody>'
    :`<tbody><tr><td><div class="empty">${q?'Nichts gefunden.':'Noch keine Posten in diesem Monat. Oben auf „+ Ausgabe eintragen“ tippen.'}</div></td></tr></tbody>`;
  // Kategorien
  const g={};L.filter(it=>it.typ==='aus').forEach(it=>{const c=it.kat||'Sonstiges';g[c]=(g[c]||0)+amt(it,Y,M)});
  const cs=Object.entries(g).sort((a,b)=>b[1]-a[1]),mx=cs[0]?cs[0][1]:1;
  $('#cats').innerHTML=cs.length?cs.map(([c,v])=>`<div class="catrow"><div class="t"><span>${esc(c)}</span><span class="num">${esc(eur.format(v))} <span class="mut">· ${Math.round(v/aus*100)} %</span></span></div><div class="bar" style="width:${(v/mx*100).toFixed(1)}%"></div></div>`).join('')
    :'<div class="empty">Keine Ausgaben in diesem Monat.</div>';
  renderGoals();
}

/* Kontostand & Übertrag */
function renderKonto(L,sal){
  const box=$('#kBox'),sb=startBalance(Y,M);
  if(sb===null){box.innerHTML=S.cfg.konto?`<p class="mut">Der Kontostand ist ab ${esc(MON[+S.cfg.konto.monat.slice(5,7)-1])} ${esc(S.cfg.konto.monat.slice(0,4))} eingetragen.</p>`
    :`<p class="mut">Mit dem Kontostand rechnet die App aus, was am Monatsende auf dem Konto sein sollte – inklusive Übertrag in den nächsten Monat.</p><button class="ghost" data-go="daten" data-focus="kBetrag">Kontostand eintragen</button>`;return}
  let nowTxt='';
  if(isNow(Y,M)){const t=new Date().getDate();let v=sb;
    for(const it of L){if(it.budget){if(it.typ==='aus')v-=spent(it,Y,M);continue}if(isDone(it.id,Y,M))v+=it.typ==='ein'?amt(it,Y,M):-amt(it,Y,M)}
    nowTxt=`<div><span class="lbl">Jetzt ungefähr</span><b class="${v<0?'neg':''}">${esc(money(v))}</b><small>abgehakte Posten und Einkäufe bis heute</small></div>`}
  const end=sb+sal;
  box.innerHTML=`<div><span class="lbl">Kontostand am 1. ${MON[M]}</span><b class="${sb<0?'neg':''}">${esc(money(sb))}</b><small>${S.cfg.konto.monat===ym(Y,M)?'selbst eingetragen':'inkl. Übertrag aus den Vormonaten'}</small></div>
    ${nowTxt}<div><span class="lbl">Ende ${MON[M]} erwartet</span><b class="${end<0?'neg':''}">${esc(money(end))}</b><small>wenn alles wie geplant läuft</small></div>`;
}

/* Verträge mit Kündigungsfrist */
function renderVertraege(){
  const today=parseD(todayStr()),list=S.items.filter(it=>it.ende&&parseD(it.ende)>=today).map(it=>({it,dl:deadline(it),end:parseD(it.ende)}))
    .filter(x=>x.dl&&daysBetween(today,x.dl)<=90).sort((a,b)=>a.dl-b.dl);
  const box=$('#vBox');box.hidden=!list.length;if(!list.length)return;
  box.innerHTML=`<b>Verträge prüfen</b><ul>`+list.map(({it,dl,end})=>{const d=daysBetween(today,dl);
    return `<li class="${d<0?'late':d<=30?'soon':''}"><span><b>${esc(it.name)}</b> – ${d<0?`Kündigungsfrist war am ${esc(dl.toLocaleDateString('de-DE'))}`:`bis <b>${esc(dl.toLocaleDateString('de-DE'))}</b> kündigen`} (Vertrag endet ${esc(end.toLocaleDateString('de-DE'))})</span><span class="mut">${d<0?'Frist vorbei – verlängert sich evtl.':d===0?'heute!':`noch ${d} Tage`}</span></li>`}).join('')+'</ul>';
}

/* Noch zu zahlen */
function renderOpen(L){
  const box=$('#openBox');box.hidden=S.cfg.showOpen===false;if(box.hidden)return;
  const exp=L.filter(it=>it.typ==='aus'),fix=exp.filter(it=>!it.budget),buds=exp.filter(it=>it.budget);
  const open=fix.filter(it=>!isDone(it.id,Y,M)).sort((a,b)=>dueDay(a)-dueDay(b)||amt(b,Y,M)-amt(a,Y,M));
  const budRest=buds.reduce((a,it)=>a+Math.max(0,plan(it,Y,M)-spent(it,Y,M)),0);
  const total=sumT(exp,'aus',Y,M),rest=open.reduce((a,it)=>a+amt(it,Y,M),0)+(isPast(Y,M)?0:budRest),paid=Math.max(0,total-rest);
  const incRest=L.filter(it=>it.typ==='ein'&&!isDone(it.id,Y,M)).reduce((a,it)=>a+amt(it,Y,M),0);
  const past=isPast(Y,M),td=now.getDate();
  const late=open.filter(it=>past||(isNow(Y,M)&&dueDay(it)<td)),lateSum=late.reduce((a,it)=>a+amt(it,Y,M),0);
  $('#oSum').textContent=eur.format(rest);
  $('#oSub').textContent=!exp.length?'Keine Ausgaben in diesem Monat':!open.length&&!budRest?'Alles bezahlt':
    `${open.length} von ${fix.length} Zahlungen offen`+(budRest&&!past?` · plus ${eur.format(budRest)} Rest-Budget`:'')+(lateSum?` · ${eur.format(lateSum)} schon fällig`:'');
  $('#oBar').style.width=(total?paid/total*100:0).toFixed(1)+'%';
  $('#oTxt').textContent=(total?`${eur.format(paid)} von ${eur.format(total)} bezahlt bzw. ausgegeben.`:'')+(incRest?` Noch erwartet an Einnahmen: ${eur.format(incRest)}.`:'');
  const max=8,show=open.slice(0,max);
  $('#oList').innerHTML=show.map(it=>{const lt=late.includes(it);return `<li class="${lt?'late':''}"><input type="checkbox" class="chk" data-done="${esc(it.id)}" aria-label="${esc(it.name)} bezahlt">
    <span class="on"><b>${esc(it.name)}</b><span>${lt?'fällig seit ':'fällig am '}${dueDay(it)}. ${MS[M]}</span></span><span class="oa">${esc(eur.format(amt(it,Y,M)))}</span></li>`}).join('')+
    (open.length>max?`<li class="omore">+ ${open.length-max} weitere in der Liste unten</li>`:'');
}

/* Budgets: geplant gegen tatsächlich ausgegeben */
const openSp=new Set();
function renderBudgets(L){
  const buds=L.filter(it=>it.budget&&it.typ==='aus'),box=$('#budBox');box.hidden=!buds.length;if(!buds.length)return;
  const p=ym(Y,M);
  $('#budGrid').innerHTML=buds.map(it=>{const pl=plan(it,Y,M),sp=spent(it,Y,M),r=pl?sp/pl:0,st=r>1?'over':r>=.9?'warn':'fine';
    const list=S.spends.filter(s=>s.item===it.id&&String(s.datum).slice(0,7)===p).sort((a,b)=>a.datum<b.datum?1:-1);
    const msg=st==='over'?`${eur.format(sp-pl)} über dem Budget`:st==='warn'?`Achtung: ${Math.round(r*100)} % verbraucht – noch ${eur.format(pl-sp)}`:`noch ${eur.format(pl-sp)} übrig`;
    return `<div class="bcard ${st}"><div class="bt"><b>${esc(it.name)}</b><span class="num">${esc(eur.format(sp))} <span class="mut">von ${esc(eur.format(pl))}</span></span></div>
      <div class="bbar"><i style="width:${Math.min(100,r*100).toFixed(1)}%"></i></div><p class="bmsg">${esc(msg)}</p>
      <div class="bact"><button class="btn sm" data-sp="${esc(it.id)}">+ Einkauf</button>${list.length?`<button class="ghost sm" data-splist="${esc(it.id)}" aria-expanded="${openSp.has(it.id)}">${list.length} Einkäufe ${openSp.has(it.id)?'ausblenden':'zeigen'}</button>`:''}</div>
      ${openSp.has(it.id)&&list.length?`<ul class="splist">${list.map(s=>`<li><span>${esc(fmtDate(s.datum).slice(0,6))} ${esc(s.notiz||'')}</span><span class="num">${esc(eur.format(s.betrag))}</span><button class="x" data-spdel="${esc(s.id)}" aria-label="Einkauf löschen">×</button></li>`).join('')}</ul>`:''}</div>`}).join('');
}

/* Sparziele */
function renderGoals(){
  const g=S.goals;$('#gGrid').innerHTML=g.length?g.map(x=>{const r=x.ziel?Math.min(1,x.stand/x.ziel):0,rest=Math.max(0,x.ziel-x.stand);
    let per='';if(x.bis&&rest>0){const [by,bm]=x.bis.split('-').map(Number),n=(by-now.getFullYear())*12+(bm-1-now.getMonth())+1;per=n>0?`${eur.format(rest/n)} pro Monat bis ${MON[bm-1]} ${by}`:'Zieldatum ist vorbei'}
    return `<div class="gcard"><button class="gname" data-goal="${esc(x.id)}">${esc(x.name)}</button>
      <div class="gnum"><b>${esc(eur.format(x.stand))}</b><span class="mut">von ${esc(eur.format(x.ziel))}</span></div>
      <div class="bbar g"><i style="width:${(r*100).toFixed(1)}%"></i></div>
      <p class="bmsg">${rest>0?`noch ${esc(eur.format(rest))} · ${Math.round(r*100)} %`:'Ziel erreicht!'}${per?`<br><span class="mut">${esc(per)}</span>`:''}</p>
      <div class="bact"><button class="btn sm" data-gin="${esc(x.id)}">+ Einzahlen</button><button class="ghost sm" data-gout="${esc(x.id)}">Abheben</button></div></div>`}).join('')
    :'<div class="empty">Noch keine Sparziele. Zum Beispiel „Urlaub“ oder „Neues Auto“.</div>';
}

/* ---------- Jahr ---------- */
let yData=null;
function yearData(y){const inc=[],exp=[];for(let m=0;m<12;m++){const L=monthItems(y,m);inc.push(sumT(L,'ein',y,m));exp.push(sumT(L,'aus',y,m))}return{inc,exp}}
function renderYear(){
  $('#yTitle').textContent=YY;$('#yChartT').textContent=`Einnahmen und Ausgaben pro Monat ${YY}`;
  yData=yearData(YY);const ti=yData.inc.reduce((a,b)=>a+b,0),te=yData.exp.reduce((a,b)=>a+b,0);
  $('#yIn').textContent=eur.format(ti);$('#yOut').textContent=eur.format(te);
  const ys=$('#ySal');ys.textContent=money(ti-te);ys.style.color=ti-te<0?'var(--neg)':'';
  $('#yAvg').textContent=money((ti-te)/12);
  drawChart();renderYearTable();
}
const nice=v=>{const p=10**Math.floor(Math.log10(v)),f=v/p;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p};
const barPath=(x,y,w,h)=>{if(h<=0)return'';const r=Math.min(4,w/2,h);return `M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`};
const svg=$('#chart'),tip=$('#tip');
function drawChart(){
  if(!yData)return;const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
  const sm=W<520,L=sm?8:64,R=8,T=14,B=30,iw=W-L-R,ih=H-T-B;
  const mx=nice(Math.max(1,...yData.inc,...yData.exp)),ticks=4,gw=iw/12,bw=Math.max(3,Math.min(22,(gw-10)/2));
  const yv=v=>T+ih-(v/mx)*ih;let s='';
  for(let i=0;i<=ticks;i++){const v=mx*i/ticks,yy=yv(v);s+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="${i?'var(--grid)':'var(--mut)'}"/>`;
    if(!sm)s+=`<text x="${L-8}" y="${yy+4}" text-anchor="end" font-size="12" fill="var(--mut)">${esc(eur0.format(v))}</text>`}
  for(let m=0;m<12;m++){const cx=L+gw*m+gw/2,a=yData.inc[m],b=yData.exp[m];
    s+=`<path d="${barPath(cx-bw-1,yv(a),bw,T+ih-yv(a))}" fill="var(--in)"/><path d="${barPath(cx+1,yv(b),bw,T+ih-yv(b))}" fill="var(--out)"/>`;
    s+=`<text x="${cx}" y="${H-10}" text-anchor="middle" font-size="12" fill="var(--mut)"${m===now.getMonth()&&YY===now.getFullYear()?' font-weight="700"':''}>${sm?MS[m][0]:MS[m]}</text>`;
    s+=`<rect data-m="${m}" x="${L+gw*m}" y="${T}" width="${gw}" height="${ih+B}" fill="transparent" style="cursor:pointer"/>`}
  svg.innerHTML=s;
}
const ro=new ResizeObserver(drawChart);ro.observe(svg);
svg.addEventListener('pointermove',e=>{const m=e.target.dataset?.m;if(m===undefined){tip.style.display='none';return}
  const i=+m,a=yData.inc[i],b=yData.exp[i],f=$('#fig').getBoundingClientRect(),kb=startBalance(YY,i);
  tip.innerHTML=`<b>${MON[i]} ${YY}</b><div><span><i class="sw in"></i>Einnahmen</span><span class="num">${esc(eur.format(a))}</span></div><div><span><i class="sw out"></i>Ausgaben</span><span class="num">${esc(eur.format(b))}</span></div><div style="border-top:1px solid var(--line);margin-top:4px;padding-top:4px"><span>Übrig</span><b class="num" style="margin:0;color:${a-b<0?'var(--neg)':'inherit'}">${esc(money(a-b))}</b></div>${kb!==null?`<div><span>Kontostand Ende</span><span class="num">${esc(money(kb+a-b))}</span></div>`:''}`;
  tip.style.display='block';const tw=tip.offsetWidth;let x=e.clientX-f.left+14;if(x+tw>f.width)x=e.clientX-f.left-tw-14;
  tip.style.left=Math.max(0,x)+'px';tip.style.top=Math.max(0,e.clientY-f.top-20)+'px'});
svg.addEventListener('pointerleave',()=>tip.style.display='none');
svg.addEventListener('click',e=>{const m=e.target.dataset?.m;if(m!==undefined){Y=YY;M=+m;go('monat')}});
function yearRows(y,detail){
  const rows={ein:{},aus:{}};
  S.items.forEach(it=>{for(let m=0;m<12;m++)if(occurs(it,y,m)){const k=detail?it.name:(it.kat||'Sonstiges'),o=rows[it.typ]||rows.aus;(o[k]=o[k]||Array(12).fill(0))[m]+=amt(it,y,m)}});
  return rows;
}
function renderYearTable(){
  const R=yearRows(YY,$('#yDetail').checked),cell=v=>v?`<td class="num">${esc(eur.format(v))}</td>`:'<td class="num z">–</td>';
  const tot=t=>{const a=Array(12).fill(0);Object.values(R[t]).forEach(r=>r.forEach((v,i)=>a[i]+=v));return a};
  const block=(t,label)=>{const ks=Object.keys(R[t]).sort((a,b)=>R[t][b].reduce((x,y)=>x+y,0)-R[t][a].reduce((x,y)=>x+y,0));const T=tot(t);
    return `<tr class="grp"><td colspan="14">${label}</td></tr>`+ks.map(k=>`<tr><td title="${esc(k)}">${esc(k)}</td>${R[t][k].map(cell).join('')}<td class="num"><b>${esc(eur.format(R[t][k].reduce((a,b)=>a+b,0)))}</b></td></tr>`).join('')+
    `<tr class="tot"><td>Summe ${label}</td>${T.map(v=>`<td class="num">${esc(eur.format(v))}</td>`).join('')}<td class="num">${esc(eur.format(T.reduce((a,b)=>a+b,0)))}</td></tr>`};
  const ti=tot('ein'),te=tot('aus'),sl=ti.map((v,i)=>v-te[i]),sc=v=>`<td class="num" style="color:${v<0?'var(--neg)':'inherit'}">${esc(money(v))}</td>`;
  let kRow='';const kb=MS.map((_,i)=>startBalance(YY,i));
  if(kb.some(v=>v!==null))kRow=`<tr class="sal"><td>Kontostand Monatsende</td>${kb.map((v,i)=>v===null?'<td class="num z">–</td>':sc(v+sl[i])).join('')}<td></td></tr>`;
  $('#yTab').innerHTML=`<thead><tr><th>Posten</th>${MS.map(m=>`<th class="num">${m}</th>`).join('')}<th class="num">Summe</th></tr></thead><tbody>`+
    block('ein','Einnahmen')+block('aus','Ausgaben')+`<tr class="sal"><td>Übrig</td>${sl.map(sc).join('')}${sc(sl.reduce((a,b)=>a+b,0))}</tr>${kRow}</tbody>`;
}

/* ---------- Alle Posten ---------- */
function renderPosten(){
  const f=$('#pTyp').value,q=$('#pQ').value.trim().toLowerCase();
  const fixA=S.items.filter(i=>i.typ==='aus'&&STEP[i.rhythmus]).reduce((a,i)=>a+perMonth(i),0),fixE=S.items.filter(i=>i.typ==='ein'&&STEP[i.rhythmus]).reduce((a,i)=>a+perMonth(i),0);
  $('#pSum').innerHTML=`Regelmäßige Einnahmen, auf einen Monat umgerechnet: <b class="num" style="color:var(--ink)">${esc(eur.format(fixE))}</b> · regelmäßige Kosten: <b class="num" style="color:var(--ink)">${esc(eur.format(fixA))}</b> · bleibt fest übrig: <b class="num" style="color:${fixE-fixA<0?'var(--neg)':'var(--ink)'}">${esc(money(fixE-fixA))}</b>`;
  const L=S.items.filter(i=>(!f||(f==='fix'?STEP[i.rhythmus]:f==='once'?!STEP[i.rhythmus]:f==='bud'?i.budget:f==='vert'?i.ende:i.typ===f))&&(!q||(i.name+' '+i.kat+' '+(i.notiz||'')).toLowerCase().includes(q)))
    .sort((a,b)=>a.typ===b.typ?(a.kat||'').localeCompare(b.kat||'','de')||a.name.localeCompare(b.name,'de'):(a.typ==='ein'?-1:1));
  $('#pTab').innerHTML=L.length?`<thead><tr><th>Wofür</th><th>Kategorie</th><th>Wie oft</th><th>Ab / am</th><th class="num">Betrag</th><th class="num">pro Monat</th></tr></thead><tbody>`+
    L.map(it=>{const dl=deadline(it);const extra=[it.budget?'Budget':'',it.ende?`Vertrag bis ${fmtDate(it.ende)}${dl?` · kündigen bis ${dl.toLocaleDateString('de-DE')}`:''}`:'',it.notiz||''].filter(Boolean).join(' · ');
      return `<tr class="row" data-id="${esc(it.id)}"><td><span class="nm">${esc(it.name)}</span>${extra?`<span class="nt">${esc(extra)}</span>`:''}</td><td><span class="tag">${esc(it.kat||'–')}</span></td>
      <td>${esc(RH[it.rhythmus]||'')}${it.bis?`<span class="nt">bis ${esc(it.bis.split('-').reverse().join('/'))}</span>`:''}</td><td>${esc(fmtDate(it.datum))}</td>
      <td class="num ${it.typ==='ein'?'amt-in':'amt-out'}">${it.typ==='ein'?'+':'−'}${esc(eur.format(it.betrag))}</td><td class="num mut">${STEP[it.rhythmus]?esc(eur.format(perMonth(it))):''}</td></tr>`}).join('')+'</tbody>'
    :`<tbody><tr><td><div class="empty">${q||f?'Nichts gefunden.':'Noch keine Posten. Oben auf „+ Ausgabe“ tippen.'}</div></td></tr></tbody>`;
}

/* ---------- Designs ---------- */
const DESIGNS=[
 {id:'standard',n:'Standard',d:'Kobalt-Blau, wird nachts automatisch dunkel',bg:'#fff',strip:'#1240e0',si:'#fff',ink:'#101418',a:'#257de0',b:'#f47230',fh:'"Space Grotesk"'},
 {id:'nacht',n:'Nacht',d:'Dunkel und ruhig, schont abends die Augen',bg:'#0b1020',strip:'linear-gradient(90deg,#141c3a,#26357a)',si:'#fff',ink:'#e9eefb',a:'#4ea1ff',b:'#ff8a4c',fh:'"Space Grotesk"'},
 {id:'wald',n:'Wald',d:'Sanftes Grün, entspannt',bg:'#f4f7f2',strip:'#1f5c3a',si:'#fff',ink:'#14241b',a:'#2b6cb0',b:'#c8553d',fh:'Outfit'},
 {id:'ozean',n:'Ozean',d:'Frisches Türkis, viel Luft',bg:'#f2fafb',strip:'linear-gradient(120deg,#005f73,#0a9396)',si:'#fff',ink:'#0c2a33',a:'#0a6fd6',b:'#ee6c4d',fh:'Sora'},
 {id:'sonne',n:'Sonnenuntergang',d:'Warm, von Orange bis Lila',bg:'#fff8f3',strip:'linear-gradient(100deg,#ff7a59,#c2185b 60%,#6a1b9a)',si:'#fff',ink:'#2a1420',a:'#6a1b9a',b:'#f57c00',fh:'Poppins'},
 {id:'pastell',n:'Pastell',d:'Weiche Farben, runde Ecken',bg:'#fbf7ff',strip:'linear-gradient(90deg,#ffd1e8,#d7c8ff,#c4ecff)',si:'#2d2440',ink:'#2d2440',a:'#6c8cff',b:'#ff8fab',fh:'Nunito'},
 {id:'retro',n:'Retro',d:'70er-Jahre-Streifen in Orange',bg:'#f7efe0',strip:'linear-gradient(180deg,#e85d04 0 34%,#f48c06 34% 67%,#faa307 67%)',si:'#2b1708',ink:'#3b2314',a:'#2a7f8f',b:'#d1495b',fh:'Righteous'},
 {id:'zeitung',n:'Zeitung',d:'Klassisch Schwarz auf Weiß mit Serifenschrift',bg:'#fff',strip:'#111',si:'#fff',ink:'#111',a:'#1d4ed8',b:'#b91c1c',fh:'"Playfair Display"'},
 {id:'neon',n:'Neon',d:'Dunkel mit Leuchtfarben',bg:'#07060d',strip:'linear-gradient(90deg,#120c2a,#3a0b5c)',si:'#fff',ink:'#f2eefc',a:'#36c5ff',b:'#ff3ea5',fh:'"Chakra Petch"'},
 {id:'kontrast',n:'Hoher Kontrast',d:'Besonders gut lesbar, kräftige Linien',bg:'#fff',strip:'#000',si:'#fff',ink:'#000',a:'#0033cc',b:'#c43c00',fh:'"Atkinson Hyperlegible"'}];
function curDesign(){return document.documentElement.getAttribute('data-design')||'standard'}
function applyDesign(d,persist=true){
  if(!DESIGNS.some(x=>x.id===d))d='standard';
  if(d==='standard')document.documentElement.removeAttribute('data-design');else document.documentElement.setAttribute('data-design',d);
  if(window.HP_FONT)HP_FONT(d);try{localStorage.setItem('haushaltsplan.design',d)}catch(e){}
  $$('.dcard').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===d));
  setTimeout(drawChart,60);
  if(persist&&S.cfg.design!==d){setCfg('design',d);save()}
}
function renderDesigns(){
  DESIGNS.forEach(x=>{if(window.HP_FONT)HP_FONT(x.id)});
  const ff=x=>x.fh.replace(/"/g,"'")+',system-ui,sans-serif';
  $('#dgrid').innerHTML=DESIGNS.map(x=>`<button class="dcard" data-d="${x.id}" aria-pressed="${curDesign()===x.id}">
    <span class="dprev" style="background:${x.bg};color:${x.ink}"><span class="ps" style="background:${x.strip};color:${x.si};font-family:${ff(x)}">Haushaltsplan</span>
    <span class="pb"><i style="height:38px;background:${x.a}"></i><i style="height:26px;background:${x.b}"></i><i style="height:44px;background:${x.a}"></i><i style="height:20px;background:${x.b}"></i><b style="font-family:${ff(x)}">1.042 €</b></span></span>
    <span class="dn"><span>${x.n}</span><span class="mut" aria-hidden="true">${curDesign()===x.id?'✓':''}</span></span><span class="dd">${x.d}</span></button>`).join('');
}
document.addEventListener('click',e=>{const b=e.target.closest('.dcard');if(!b)return;applyDesign(b.dataset.d);renderDesigns();toast('Design „'+DESIGNS.find(x=>x.id===b.dataset.d).n+'“ eingestellt')});
renderDesigns();

/* ---------- Gesamt ---------- */
function renderAll(){
  $('#sampleBar').hidden=!S.sample;
  if((S.cfg.design||'standard')!==curDesign()){applyDesign(S.cfg.design||'standard',false);renderDesigns()}
  $('#katList').innerHTML=[...new Set(S.items.map(i=>i.kat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de')).map(k=>`<option value="${esc(k)}">`).join('');
  const ys=new Set([now.getFullYear()]);S.items.forEach(i=>{const y=+String(i.datum).slice(0,4);if(y)ys.add(y)});
  const es=$('#expYear'),cur=+es.value||YY;es.innerHTML=[...ys].sort().map(y=>`<option${y===cur?' selected':''}>${y}</option>`).join('');
  $('#optOpen').checked=S.cfg.showOpen!==false;
  const k=S.cfg.konto;if(document.activeElement!==$('#kBetrag')&&document.activeElement!==$('#kMonat')){$('#kBetrag').value=k?String(k.betrag).replace('.',','):'';$('#kMonat').value=k?k.monat:ym(now.getFullYear(),now.getMonth())}
  $('#kClear').hidden=!k;
  renderMonth();if(!$('#v-jahr').hidden)renderYear();renderPosten();renderShare();renderAcct();
}
function commit(){save();renderAll()}
$('#optOpen').onchange=e=>{setCfg('showOpen',e.target.checked);commit();toast(e.target.checked?'„Noch zu zahlen“ wird angezeigt':'„Noch zu zahlen“ ausgeblendet')};
$('#kSave').onclick=()=>{const b=parseAmount($('#kBetrag').value),m=$('#kMonat').value;
  if(isNaN(b)){toast('Bitte einen Kontostand eintragen, z. B. 1.250,00');$('#kBetrag').focus();return}
  if(!m){toast('Bitte den Monat wählen');return}
  setCfg('konto',{betrag:Math.round(b*100)/100,monat:m});commit();toast('Kontostand gespeichert – ab jetzt mit Übertrag')};
$('#kClear').onclick=()=>{const old=S.cfg.konto;setCfg('konto',null);commit();toast('Kontostand entfernt',()=>{setCfg('konto',old);commit()})};

/* ---------- Navigation ---------- */
const VIEWS=['monat','jahr','posten','daten'];
function go(v,push=true){
  if(!VIEWS.includes(v))v='monat';
  VIEWS.forEach(x=>$('#v-'+x).hidden=x!==v);
  $$('.tabs a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(push&&location.hash!=='#'+v){try{history.replaceState(null,'','#'+v)}catch(e){location.hash=v}}
  if(v==='jahr')renderYear();if(v==='monat')renderMonth();window.scrollTo(0,0);
  if(v==='daten'&&user&&!user.emailVerified&&user.reload)user.reload().then(()=>{user=auth.currentUser||user;renderAcct()}).catch(()=>{});
}
$$('.tabs a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();go(a.getAttribute('href').slice(1))}));
window.addEventListener('hashchange',()=>go(location.hash.slice(1),false));
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;go(b.dataset.go);if(b.dataset.focus)setTimeout(()=>{const el=$('#'+b.dataset.focus);if(el){el.scrollIntoView({block:'center'});el.focus()}},50)});
$('#mPrev').onclick=()=>{M--;if(M<0){M=11;Y--}renderMonth()};
$('#mNext').onclick=()=>{M++;if(M>11){M=0;Y++}renderMonth()};
$('#mToday').onclick=()=>{Y=now.getFullYear();M=now.getMonth();renderMonth()};
$('#yPrev').onclick=()=>{YY--;renderYear()};$('#yNext').onclick=()=>{YY++;renderYear()};
$$('[data-print]').forEach(b=>b.onclick=()=>window.print());
$('#yDetail').onchange=renderYearTable;
$('#mQ').oninput=renderMonth;$('#pQ').oninput=renderPosten;$('#pTyp').onchange=renderPosten;
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,dialog'))return;
  if(!$('#v-monat').hidden){if(e.key==='ArrowLeft')$('#mPrev').click();if(e.key==='ArrowRight')$('#mNext').click()}
  if(!$('#v-jahr').hidden){if(e.key==='ArrowLeft')$('#yPrev').click();if(e.key==='ArrowRight')$('#yNext').click()}});

/* ---------- Schriftgröße ---------- */
function zoom(z){document.documentElement.style.fontSize=(16*z)+'px';$$('.zoom button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.z===z));try{localStorage.setItem(ZKEY,z)}catch(e){}drawChart()}
$$('.zoom button').forEach(b=>b.onclick=()=>zoom(+b.dataset.z));
let z0=1;try{z0=+localStorage.getItem(ZKEY)||1}catch(e){}zoom(z0);

/* ---------- Toast & Rückfragen ---------- */
let tt;function toast(msg,undo){$('#toastT').textContent=msg;const b=$('#toastB');b.hidden=!undo;b.onclick=()=>{undo();hide()};const t=$('#toast');t.style.display='flex';clearTimeout(tt);tt=setTimeout(hide,undo?8000:4000);function hide(){t.style.display='none'}}
function ask(title,text,ok='OK',extra=''){return new Promise(res=>{const d=$('#ask');$('#askT').textContent=title;$('#askP').textContent=text;$('#askX').innerHTML=extra;$('#askYes').textContent=ok;$('#askNo').hidden=false;
  $('#askYes').onclick=()=>{d.close();res(true)};$('#askNo').onclick=()=>{d.close();res(false)};d.oncancel=()=>res(false);d.showModal()})}
function info(title,text){return new Promise(res=>{const d=$('#ask');$('#askT').textContent=title;$('#askP').textContent=text;$('#askX').innerHTML='';$('#askYes').textContent='OK';$('#askNo').hidden=true;
  $('#askYes').onclick=()=>{d.close();res(true)};d.oncancel=()=>res(true);d.showModal()})}
// Betrag abfragen (Einzahlen/Abheben)
function askAmount(title,label){return new Promise(res=>{const d=$('#amtDlg');$('#aT').textContent=title;$('#aL').textContent=label;$('#aV').value='';$('#aErr').textContent='';
  $('#aForm').onsubmit=e=>{e.preventDefault();const v=Math.abs(parseAmount($('#aV').value));if(!(v>0)){$('#aErr').textContent='Bitte einen Betrag eintragen.';return}d.close();res(Math.round(v*100)/100)};
  $('#aNo').onclick=()=>{d.close();res(null)};d.oncancel=()=>res(null);d.showModal();$('#aV').focus()})}
// Passwort abfragen (Passwort ändern / Konto löschen); run(altesPw, neuesPw) wird ausgeführt, Fehler bleiben im Dialog
function askPw(mode,run){return new Promise(res=>{const d=$('#pwDlg'),chg=mode==='change';
  $('#pwT').textContent=chg?'Passwort ändern':'Konto löschen';
  $('#pwP').textContent=chg?'Zur Sicherheit erst das jetzige Passwort eintragen, dann das neue.':'Das Konto wird endgültig gelöscht – und mit ihm der eigene Plan. Tipp: vorher eine Sicherung speichern. Zur Bestätigung das Passwort eintragen.';
  $('#pwNewBox').hidden=!chg;$('#pwOld').value='';$('#pwNew').value='';$('#pwNew2').value='';$('#pwErr').textContent='';
  $('#pwOk').textContent=chg?'Passwort ändern':'Endgültig löschen';$('#pwOk').classList.toggle('danger',!chg);
  $('#pwForm').onsubmit=async e=>{e.preventDefault();const old=$('#pwOld').value,nw=$('#pwNew').value;
    if(!old){$('#pwErr').textContent='Bitte das jetzige Passwort eintragen.';return}
    if(chg){if(nw.length<8){$('#pwErr').textContent='Das neue Passwort braucht mindestens 8 Zeichen.';return}if(nw!==$('#pwNew2').value){$('#pwErr').textContent='Die beiden neuen Passwörter sind nicht gleich.';return}}
    const btn=$('#pwOk'),t=btn.textContent;btn.disabled=true;btn.textContent='Bitte warten …';
    try{await run(old,nw);d.close();res(true)}catch(err){$('#pwErr').textContent=deErr(err)}finally{btn.disabled=false;btn.textContent=t}};
  $('#pwNo').onclick=()=>{d.close();res(false)};d.oncancel=()=>res(false);d.showModal();$('#pwOld').focus()})}

/* ---------- Posten-Formular ---------- */
const dlg=$('#dlg');let editId=null,fTyp='aus';
function setTyp(t){fTyp=t;$$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));syncRh()}
function syncRh(){const once=$('#fRh').value==='einmalig';$('#fDatL').textContent=once?'Datum':'Ab wann?';$('#fBisBox').hidden=once;
  $('#fBudBox').hidden=once||fTyp!=='aus';const it=editId&&S.items.find(i=>i.id===editId);$('#fOverBox').hidden=!it||once||!occurs(it,Y,M)||!STEP[it.rhythmus]}
$$('.seg button').forEach(b=>b.onclick=()=>setTyp(b.dataset.t));$('#fRh').onchange=syncRh;
function openForm(it,typ){
  editId=it?it.id:null;$('#fT').textContent=it?'Posten ändern':(typ==='ein'?'Neue Einnahme':'Neue Ausgabe');
  $('#fName').value=it?it.name:'';$('#fBetrag').value=it?String(it.betrag).replace('.',','):'';
  $('#fKat').value=it?it.kat||'':'';$('#fRh').value=it?it.rhythmus:'einmalig';
  const viewDate=isNow(Y,M)?todayStr():`${Y}-${pad(M+1)}-01`;
  $('#fDat').value=it?it.datum:viewDate;$('#fBis').value=it?it.bis||'':'';$('#fNote').value=it?it.notiz||'':'';
  $('#fBud').checked=!!(it&&it.budget);$('#fEnde').value=it?it.ende||'':'';$('#fFrist').value=it&&it.frist?String(it.frist):'0';
  $('#fVert').open=!!(it&&it.ende);
  $('#fOverL').textContent=`Nur im ${MON[M]} ${Y} anderer Betrag (optional)`;
  $('#fOver').value=it&&overridden(it,Y,M)?String(plan(it,Y,M)).replace('.',','):'';$('#fOver').placeholder=it?String(it.betrag).replace('.',','):'';
  $('#fDel').hidden=!it;$('#fErr').textContent='';setTyp(it?it.typ:typ||'aus');dlg.showModal();$('#fName').focus();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(b)openForm(null,b.dataset.add)});
$('#fCancel').onclick=()=>dlg.close();
$('#frm').addEventListener('submit',e=>{e.preventDefault();
  const name=$('#fName').value.trim(),betrag=Math.abs(parseAmount($('#fBetrag').value)),datum=$('#fDat').value;
  if(!name){$('#fErr').textContent='Bitte eintragen, wofür das ist.';$('#fName').focus();return}
  if(!(betrag>0)){$('#fErr').textContent='Bitte einen Betrag eintragen, z. B. 49,90';$('#fBetrag').focus();return}
  if(!datum){$('#fErr').textContent='Bitte ein Datum wählen.';return}
  const ovRaw=$('#fOver').value.trim(),ov=ovRaw?Math.abs(parseAmount(ovRaw)):null;
  if(ovRaw&&isNaN(ov)){$('#fErr').textContent='Der Betrag für diesen Monat ist ungültig.';return}
  const rh=$('#fRh').value,o={typ:fTyp,name,betrag:Math.round(betrag*100)/100,kat:$('#fKat').value.trim(),rhythmus:rh,datum,bis:rh==='einmalig'?'':$('#fBis').value,notiz:$('#fNote').value.trim(),
    budget:fTyp==='aus'&&rh!=='einmalig'&&$('#fBud').checked,ende:$('#fEnde').value||'',frist:+$('#fFrist').value||0};
  let it;if(editId){it=S.items.find(i=>i.id===editId);Object.assign(it,o);touch(it)}else{it=touch({id:uid(),...o});S.items.push(it)}
  if(!$('#fOverBox').hidden){const k=dkey(it.id,Y,M),had=overridden(it,Y,M);
    if(ov!==null&&Math.abs(ov-it.betrag)>0.004)S.over[k]={v:Math.round(ov*100)/100,t:ts()};else if(had)S.over[k]={v:null,t:ts()}}
  dlg.close();commit();toast(editId?'Änderung gespeichert':`„${name}“ eingetragen`)});
$('#fDel').onclick=()=>{const it=removeRec('items',editId);if(!it)return;dlg.close();commit();
  toast(`„${it.name}“ gelöscht`,()=>{restoreRec('items',it);commit()})};
document.addEventListener('click',e=>{if(e.target.matches('[data-done]'))return;const tr=e.target.closest('tr.row');if(tr){const it=S.items.find(i=>i.id===tr.dataset.id);if(it)openForm(it)}});
document.addEventListener('change',e=>{const id=e.target.dataset?.done;if(!id)return;S.done[dkey(id,Y,M)]=(e.target.checked?1:-1)*ts();commit()});

/* ---------- Einkäufe zu Budgets ---------- */
const spDlg=$('#spDlg');
function openSpend(itemId){
  const buds=S.items.filter(i=>i.budget&&i.typ==='aus'&&occurs(i,Y,M));
  if(!buds.length){info('Noch kein Budget','Ein Budget legt man an, indem man bei einer regelmäßigen Ausgabe (z. B. Lebensmittel) „Als Budget führen“ anhakt.');return}
  $('#spItem').innerHTML=buds.map(i=>`<option value="${esc(i.id)}"${i.id===itemId?' selected':''}>${esc(i.name)} (noch ${esc(eur.format(Math.max(0,plan(i,Y,M)-spent(i,Y,M))))})</option>`).join('');
  $('#spBetrag').value='';$('#spNote').value='';$('#spErr').textContent='';$('#spDat').value=isNow(Y,M)?todayStr():`${Y}-${pad(M+1)}-01`;
  spDlg.showModal();$('#spBetrag').focus();
}
$('#spAdd').onclick=()=>openSpend();$('#spNo').onclick=()=>spDlg.close();
$('#spForm').addEventListener('submit',e=>{e.preventDefault();const b=Math.abs(parseAmount($('#spBetrag').value)),d=$('#spDat').value;
  if(!(b>0)){$('#spErr').textContent='Bitte einen Betrag eintragen.';return}if(!d){$('#spErr').textContent='Bitte ein Datum wählen.';return}
  const it=S.items.find(i=>i.id===$('#spItem').value);S.spends.push(touch({id:uid(),item:it.id,datum:d,betrag:Math.round(b*100)/100,notiz:$('#spNote').value.trim()}));
  spDlg.close();commit();const r=plan(it,Y,M)-spent(it,Y,M);toast(r>=0?`Eingetragen – bei ${it.name} sind noch ${eur.format(r)} übrig`:`Eingetragen – ${it.name} ist ${eur.format(-r)} über dem Budget`)});
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-sp]');if(a){openSpend(a.dataset.sp);return}
  const l=e.target.closest('[data-splist]');if(l){const id=l.dataset.splist;openSp.has(id)?openSp.delete(id):openSp.add(id);renderMonth();return}
  const x=e.target.closest('[data-spdel]');if(x){const r=removeRec('spends',x.dataset.spdel);if(r){commit();toast('Einkauf gelöscht',()=>{restoreRec('spends',r);commit()})}}
});

/* ---------- Sparziele ---------- */
const gDlg=$('#goalDlg');let goalId=null;
function openGoal(g){goalId=g?g.id:null;$('#gT').textContent=g?'Sparziel ändern':'Neues Sparziel';$('#gName').value=g?g.name:'';
  $('#gZiel').value=g?String(g.ziel).replace('.',','):'';$('#gStand').value=g?String(g.stand).replace('.',','):'';$('#gBis').value=g?g.bis||'':'';
  $('#gDel').hidden=!g;$('#gErr').textContent='';gDlg.showModal();$('#gName').focus()}
$('#gAdd').onclick=()=>openGoal(null);$('#gNo').onclick=()=>gDlg.close();
$('#gForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#gName').value.trim(),z=Math.abs(parseAmount($('#gZiel').value)),st=parseAmount($('#gStand').value||'0');
  if(!name){$('#gErr').textContent='Bitte einen Namen eintragen.';return}if(!(z>0)){$('#gErr').textContent='Bitte den Zielbetrag eintragen.';return}
  const o={name,ziel:Math.round(z*100)/100,stand:Math.round((isNaN(st)?0:st)*100)/100,bis:$('#gBis').value||''};
  if(goalId)touch(Object.assign(S.goals.find(g=>g.id===goalId),o));else S.goals.push(touch({id:uid(),...o}));
  gDlg.close();commit();toast('Sparziel gespeichert')});
$('#gDel').onclick=()=>{const g=removeRec('goals',goalId);if(!g)return;gDlg.close();commit();toast(`„${g.name}“ gelöscht`,()=>{restoreRec('goals',g);commit()})};
document.addEventListener('click',async e=>{
  const n=e.target.closest('[data-goal]');if(n){openGoal(S.goals.find(g=>g.id===n.dataset.goal));return}
  const i=e.target.closest('[data-gin],[data-gout]');if(!i)return;const id=i.dataset.gin||i.dataset.gout,out=!!i.dataset.gout,g=S.goals.find(x=>x.id===id);if(!g)return;
  const v=await askAmount(out?`Von „${g.name}“ abheben`:`In „${g.name}“ einzahlen`,out?'Wie viel wurde entnommen?':'Wie viel wurde zurückgelegt?');if(v===null)return;
  const g2=S.goals.find(x=>x.id===id);if(!g2)return;g2.stand=Math.round((g2.stand+(out?-v:v))*100)/100;touch(g2);commit();
  toast(out?`${eur.format(v)} abgehoben`:g2.stand>=g2.ziel?`Geschafft – Ziel „${g2.name}“ erreicht!`:`${eur.format(v)} eingezahlt – noch ${eur.format(g2.ziel-g2.stand)}`)});

/* ---------- Aufräumen ---------- */
async function clearSample(){if(await ask('Beispiele entfernen?','Alle Beispielzahlen, Einkäufe, Sparziele und der Beispiel-Kontostand werden gelöscht. Danach ist der Plan leer und bereit für die eigenen Zahlen.','Ja, entfernen')){
  replaceAll({items:[],spends:[],goals:[],cfg:{konto:null}});S.sample=false;commit();toast('Beispiele entfernt – jetzt die eigenen Posten eintragen')}}
$('#clearSample').onclick=clearSample;$('#delSample').onclick=()=>S.sample?clearSample():toast('Es sind keine Beispieldaten mehr da');
$('#delAll').onclick=async()=>{if(await ask('Wirklich alles löschen?','Alle Posten, Einkäufe und Sparziele werden gelöscht. Tipp: vorher eine Sicherung speichern.','Alles löschen')){
  const old=snapshot();replaceAll({items:[],spends:[],goals:[],cfg:{}});S.sample=false;commit();toast('Alles gelöscht',()=>{replaceAll(old);commit()})}};

/* ---------- Dateien ---------- */
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(`„${name}“ wird gespeichert – meist im Ordner „Downloads“`)}
$('#bkSave').onclick=()=>download(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}),`Haushaltsplan Sicherung ${todayStr()}.json`);
$('#bkLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=norm(JSON.parse(await f.text()));if(!d)throw 0;
    if(await ask('Sicherung laden?',`In der Datei sind ${d.items.length} Posten, ${d.spends.length} Einkäufe und ${d.goals.length} Sparziele. Die jetzigen Daten werden dadurch ersetzt.`,'Laden')){
      const old=snapshot();replaceAll(d);S.sample=false;commit();toast('Sicherung geladen',()=>{replaceAll(old);commit()})}}
  catch(err){toast('Diese Datei ist keine gültige Sicherung.')}};
let xlsxP=null;
function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);return xlsxP=xlsxP||new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=()=>res(window.XLSX);s.onerror=()=>{xlsxP=null;rej()};document.head.append(s)})}
$('#expXlsx').onclick=async()=>{let X;try{X=await loadXLSX()}catch(e){toast('Für Excel wird eine Internetverbindung gebraucht.');return}
  const y=+$('#expYear').value||YY,R=yearRows(y,true),aoa=[[`Haushaltsplan ${y}`],[],['Posten',...MON,'Summe']];
  const r2=v=>Math.round(v*100)/100;
  const add=(t,label)=>{aoa.push([label]);const T=Array(12).fill(0);Object.entries(R[t]).forEach(([k,r])=>{aoa.push([k,...r.map(r2),r2(r.reduce((a,b)=>a+b,0))]);r.forEach((v,i)=>T[i]+=v)});
    aoa.push([`Summe ${label}`,...T.map(r2),r2(T.reduce((a,b)=>a+b,0))]);aoa.push([]);return T};
  const ti=add('ein','Einnahmen'),te=add('aus','Ausgaben');const sl=ti.map((v,i)=>r2(v-te[i]));aoa.push(['Übrig',...sl,r2(sl.reduce((a,b)=>a+b,0))]);
  const kb=MS.map((_,i)=>startBalance(y,i));if(kb.some(v=>v!==null))aoa.push(['Kontostand Monatsende',...kb.map((v,i)=>v===null?'':r2(v+sl[i]))]);
  const ws1=X.utils.aoa_to_sheet(aoa);ws1['!cols']=[{wch:28},...Array(13).fill({wch:11})];
  const ws2=X.utils.aoa_to_sheet([['Art','Bezeichnung','Kategorie','Betrag','Wie oft','Ab / am','Endet','Budget','Vertrag bis','Kündigungsfrist (Monate)','Notiz'],...S.items.map(i=>[i.typ==='ein'?'Einnahme':'Ausgabe',i.name,i.kat,i.betrag,RH[i.rhythmus],i.datum,i.bis,i.budget?'ja':'',i.ende||'',i.frist||'',i.notiz])]);
  ws2['!cols']=[{wch:10},{wch:28},{wch:16},{wch:10},{wch:14},{wch:12},{wch:10},{wch:8},{wch:12},{wch:10},{wch:30}];
  const ws3=X.utils.aoa_to_sheet([['Datum','Budget','Betrag','Notiz'],...S.spends.filter(s=>String(s.datum).startsWith(String(y))).sort((a,b)=>a.datum<b.datum?-1:1).map(s=>[s.datum,(S.items.find(i=>i.id===s.item)||{}).name||'',s.betrag,s.notiz||''])]);
  const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws1,`Jahr ${y}`);X.utils.book_append_sheet(wb,ws2,'Alle Posten');X.utils.book_append_sheet(wb,ws3,'Einkäufe');
  try{X.writeFile(wb,`Haushaltsplan ${y}.xlsx`);toast(`„Haushaltsplan ${y}.xlsx“ wird gespeichert – meist im Ordner „Downloads“`)}catch(e){toast('Speichern ist hier nicht erlaubt.')}};

/* ---------- Excel einlesen ---------- */
const CATS=[[/miete|nebenkost|wohn|hausgeld|grundsteuer|kredit|darlehen/,'Wohnen'],[/strom|gas|heiz|wasser|öl|fernwärme|energie/,'Energie'],[/versich|haftpflicht|hausrat|kasko/,'Versicherungen'],[/auto|kfz|tank|benzin|diesel|werkstatt|tüv/,'Auto'],[/internet|telefon|handy|mobil|rundfunk|gez|dsl|netflix|spotify|stream|abo/,'Kommunikation & Abos'],[/lebensmittel|einkauf|essen|super|drogerie/,'Lebensmittel'],[/gehalt|lohn|bonus|weihnachtsgeld|urlaubsgeld/,'Arbeit'],[/rente|pension/,'Rente'],[/kindergeld|unterhalt|eltern/,'Familie'],[/spar|anlage|depot|etf|bauspar/,'Sparen'],[/urlaub|reise|freizeit|verein|sport|hobby|geschenk/,'Freizeit']];
const guessCat=n=>{n=n.toLowerCase();for(const [re,c] of CATS)if(re.test(n))return c;return 'Sonstiges'};
const isIncome=n=>/gehalt|lohn|rente|pension|kindergeld|einnahm|einkommen|zinsen|erstattung|bonus|weihnachtsgeld|urlaubsgeld|unterhalt|nebenjob|miet(ein|einnahm)/i.test(n);
const MRE=[/^jan/,/^feb/,/^m(ä|ae|a)r/,/^apr/,/^ma[iy]/,/^jun/,/^jul/,/^aug/,/^sep/,/^o[kc]t/,/^nov/,/^de[zc]/];
const SKIP=/summe|gesamt|saldo|übrig|uebrig|differenz|total|rest\b|bilanz|ergebnis/i;
function xlDate(v,y){if(typeof v==='number'&&v>20000){const d=new Date(Math.round((v-25569)*864e5));return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`}
  const s=String(v||'').trim();let m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);if(m)return `${m[3].length===2?'20'+m[3]:m[3]}-${pad(m[2])}-${pad(m[1])}`;
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[0]:''}
function parseRh(v){v=String(v||'').toLowerCase();if(!v)return'';if(/einmal/.test(v))return'einmalig';if(/viertel|quartal|3 monat/.test(v))return'quartal';if(/halb|6 monat/.test(v))return'halbjahr';if(/jähr|jaehr|jahr/.test(v))return'jahr';if(/monat/.test(v))return'monatlich';return''}
function parseSheet(rows,year){
  const norm=v=>String(v??'').trim().toLowerCase(),out=[];
  for(let hi=0;hi<Math.min(rows.length,40);hi++){
    const h=(rows[hi]||[]).map(norm),mc=MRE.map(re=>h.findIndex(c=>re.test(c)));
    if(mc.filter(i=>i>=0).length>=6){ // Monatsspalten
      const first=Math.min(...mc.filter(i=>i>=0)),kc=h.findIndex(c=>c.includes('kateg'));let sec='';
      for(let r=hi+1;r<rows.length;r++){const row=rows[r]||[];let label='';for(let c=0;c<first;c++){if(c===kc)continue;const v=row[c];if(typeof v==='string'&&v.trim()){label=v.trim();break}}
        if(!label)continue;const vals=mc.map(c=>c>=0?parseAmount(row[c]):NaN).map(v=>isNaN(v)?0:v);
        if(!vals.some(v=>v)){if(/einnahm|einkommen|eingäng|eingang|einkünfte/i.test(label))sec='ein';else if(/ausgab|kosten|verbindlich|abgäng/i.test(label))sec='aus';continue}
        if(SKIP.test(label))continue;
        const typ=sec||(vals.some(v=>v<0)?'aus':isIncome(label)?'ein':'aus'),kat=kc>=0&&row[kc]?String(row[kc]).trim():(typ==='ein'&&!isIncome(label)?'Sonstiges':guessCat(label));
        const nz=vals.map((v,i)=>[Math.abs(v),i]).filter(x=>x[0]);
        if(nz.length>=10&&nz.every(x=>Math.abs(x[0]-nz[0][0])<0.005))out.push({typ,name:label,kat,betrag:nz[0][0],rhythmus:'monatlich',datum:`${year}-${pad(nz[0][1]+1)}-01`,bis:'',notiz:''});
        else nz.forEach(([v,i])=>out.push({typ,name:label,kat,betrag:v,rhythmus:'einmalig',datum:`${year}-${pad(i+1)}-01`,bis:'',notiz:''}));
      }return out}
    const bc=h.findIndex(c=>/betrag|summe|kosten|€|eur/.test(c)&&!SKIP.test(c)||c==='betrag');
    if(bc>=0&&h.some(c=>c)){ // Liste
      const f=re=>h.findIndex(c=>re.test(c)),nc=f(/bezeichn|posten|position|name|beschreib|zweck|verwendung|was|wofür/),kc=f(/kateg/),dc=f(/datum|date|fällig|tag/),tc=f(/^typ|^art$|art|ein.*aus/),rc=f(/rhythm|interv|häufig|turnus|wie oft|zahlweise/);
      for(let r=hi+1;r<rows.length;r++){const row=rows[r]||[];let name=nc>=0?String(row[nc]??'').trim():'';if(!name)name=String(row.find((v,i)=>i!==bc&&typeof v==='string'&&v.trim())||'').trim();
        const b=parseAmount(row[bc]);if(!name||isNaN(b)||!b||SKIP.test(name))continue;
        const tv=tc>=0?norm(row[tc]):'',typ=/ein/.test(tv)?'ein':/aus/.test(tv)?'aus':b<0?'aus':isIncome(name)?'ein':'aus';
        const datum=dc>=0?xlDate(row[dc],year):'',rh=parseRh(rc>=0?row[rc]:'')||(datum?'einmalig':'monatlich');
        out.push({typ,name,kat:kc>=0&&row[kc]?String(row[kc]).trim():guessCat(name),betrag:Math.abs(b),rhythmus:rh,datum:datum||`${year}-01-01`,bis:'',notiz:''})}
      return out}
  }return out;
}

$('#impFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let X;
  try{X=await loadXLSX()}catch(err){toast('Zum Einlesen von Excel wird eine Internetverbindung gebraucht.');return}
  let found=[],sheetName='';const yr=+$('#expYear').value||now.getFullYear();
  try{const wb=X.read(await f.arrayBuffer(),{type:'array'});
    for(const n of wb.SheetNames){const rows=X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''});const r=parseSheet(rows,yr);if(r.length>found.length){found=r;sheetName=n}}}
  catch(err){toast('Die Datei konnte nicht gelesen werden.');return}
  if(!found.length){info('Nichts erkannt','In der Datei wurden keine Posten mit Beträgen gefunden. Am besten klappt es mit einer Spalte „Betrag“ oder mit Monatsspalten (Jan, Feb, …).');return}
  const ne=found.filter(i=>i.typ==='ein').length,na=found.length-ne,names=[...new Set(found.map(i=>i.name))];
  const ok=await ask('Excel-Datei einlesen?',`Im Blatt „${sheetName}“ gefunden: ${names.length} Posten (${ne} Einnahmen-Einträge, ${na} Ausgaben-Einträge).`,'Übernehmen',
    `<p class="mut" style="margin:.25rem 0 .75rem;font-size:.9rem">${esc(names.slice(0,10).join(', '))}${names.length>10?' …':''}</p>
     <label class="opt"><input type="checkbox" id="impRep" ${S.sample||!S.items.length?'checked':''}> Jetzige Daten ersetzen (sonst werden die Posten hinzugefügt)</label>
     <p class="mut" style="font-size:.85rem;margin:.6rem 0 0">Monatstabellen werden ins Jahr ${yr} eingetragen. Danach unter „Alle Posten“ kurz prüfen, ob Einnahmen und Ausgaben richtig zugeordnet sind.</p>`);
  if(!ok)return;const rep=$('#impRep').checked,old=snapshot();
  if(rep)replaceAll({items:[],spends:[],goals:[],cfg:{konto:S.sample?null:S.cfg.konto}});
  found.forEach(i=>S.items.push(touch({id:uid(),...i})));S.sample=false;Y=yr;YY=yr;commit();go('posten');
  toast(`${found.length} Einträge übernommen`,()=>{replaceAll(old);commit()})};

/* ---------- Gemeinsamer Plan ---------- */
const isOwner=()=>user&&planId===user.uid;
const inviteLink=()=>location.origin+location.pathname+'?einladung='+encodeURIComponent(planId);
function renderShare(){
  const box=$('#shareBox');if(!box)return;
  if(!db||!user){box.innerHTML='<p class="mut">Gemeinsame Pläne gibt es nur mit Anmeldung.</p>';return}
  const m=planMeta||{},mails=m.memberEmails||[],inv=m.invites||[];
  if(isOwner()){
    const others=mails.filter(x=>x!==myMail());
    box.innerHTML=`<p>Lade z. B. deine Frau oder deinen Sohn ein. Dann seht ihr denselben Plan – Änderungen erscheinen sofort bei allen.</p>
      ${others.length?`<p><b>Mitglieder:</b></p><ul class="mlist">${others.map(x=>`<li><span>${esc(x)}</span><button class="ghost sm" data-unmember="${esc(x)}">Entfernen</button></li>`).join('')}</ul>`:''}
      ${inv.length?`<p><b>Eingeladen, noch nicht beigetreten:</b></p><ul class="mlist">${inv.map(x=>`<li><span>${esc(x)}</span><button class="ghost sm" data-uninvite="${esc(x)}">Zurückziehen</button></li>`).join('')}</ul>`:''}
      <form id="invForm" class="row2" novalidate><input id="invMail" type="email" placeholder="E-Mail der Person" aria-label="E-Mail der eingeladenen Person" style="flex:1;min-width:200px"><button class="btn pri" type="submit">Einladen</button></form>
      ${inv.length?`<p class="mut" style="font-size:.9rem;margin-top:1rem">Schick der Person diesen Link. Sie meldet sich damit an oder erstellt ein Konto mit genau dieser E-Mail:</p>
      <div class="row2"><input readonly value="${esc(inviteLink())}" aria-label="Einladungslink" id="invLink" style="flex:1;min-width:200px"><button class="btn" id="invCopy" type="button">Link kopieren</button></div>`:''}`;
  }else{
    box.innerHTML=`<p>Du nutzt den gemeinsamen Plan von <b>${esc(mails[0]||'jemand anderem')}</b>${mails.length>1?` zusammen mit ${mails.length-1} weiteren`:''}.</p>
      <p class="mut" style="font-size:.9rem">Dein eigener Plan bleibt gespeichert. Wenn du den gemeinsamen Plan verlässt, siehst du wieder deinen eigenen.</p>
      <div class="row2"><button class="btn" id="leavePlan">Gemeinsamen Plan verlassen</button></div>`;
  }
}
document.addEventListener('submit',async e=>{if(e.target.id!=='invForm')return;e.preventDefault();
  const m=$('#invMail').value.trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(m)){toast('Bitte eine gültige E-Mail eintragen');return}
  if(m===myMail()){toast('Das ist deine eigene E-Mail');return}
  try{await withTimeout(planRef().update({invites:firebase.firestore.FieldValue.arrayUnion(m)}),12000);
    planMeta={...planMeta,invites:[...new Set([...(planMeta.invites||[]),m])]};renderShare();
    const l=inviteLink();try{await navigator.clipboard.writeText(l);toast('Eingeladen – der Link ist kopiert. Jetzt z. B. per WhatsApp schicken.')}catch(x){toast('Eingeladen – jetzt den Link unten verschicken')}}
  catch(err){toast('Einladen hat nicht geklappt: '+deErr(err))}});
document.addEventListener('click',async e=>{
  if(e.target.id==='invCopy'){try{await navigator.clipboard.writeText(inviteLink());toast('Link kopiert')}catch(x){$('#invLink').select();toast('Link markiert – jetzt kopieren')}return}
  const u=e.target.closest('[data-uninvite]');if(u){try{await planRef().update({invites:firebase.firestore.FieldValue.arrayRemove(u.dataset.uninvite)});toast('Einladung zurückgezogen')}catch(err){toast(deErr(err))}return}
  const r=e.target.closest('[data-unmember]');if(r){const mail=r.dataset.unmember;
    if(!await ask('Mitglied entfernen?',`${mail} sieht den Plan danach nicht mehr.`,'Entfernen'))return;
    try{await db.runTransaction(async tx=>{const s=await tx.get(planRef()),d=s.data(),i=(d.memberEmails||[]).indexOf(mail);if(i<0)return;
      const mem=[...(d.members||[])],em=[...(d.memberEmails||[])];mem.splice(i,1);em.splice(i,1);tx.update(planRef(),{members:mem,memberEmails:em})});toast(`${mail} entfernt`)}catch(err){toast(deErr(err))}return}
  if(e.target.id==='leavePlan'){if(!await ask('Gemeinsamen Plan verlassen?','Du siehst danach wieder deinen eigenen Plan. Zurück kommst du nur mit einer neuen Einladung.','Verlassen'))return;
    try{await leavePlan();toast('Du siehst jetzt wieder deinen eigenen Plan')}catch(err){toast(deErr(err))}}
});
async function leavePlan(){
  const pid=planId;
  await db.runTransaction(async tx=>{const ref=planRef(pid),s=await tx.get(ref);if(!s.exists)return;const d=s.data(),i=(d.members||[]).indexOf(user.uid);if(i<0)return;
    const mem=[...d.members],em=[...(d.memberEmails||[])];mem.splice(i,1);if(i<em.length)em.splice(i,1);tx.update(ref,{members:mem,memberEmails:em})});
  await userRef().set({plan:user.uid});await switchPlan(user.uid);
}
async function planLost(){ // aus gemeinsamem Plan entfernt
  if(!user||planId===user.uid)return;
  try{await userRef().set({plan:user.uid})}catch(e){}
  await switchPlan(user.uid);info('Gemeinsamer Plan nicht mehr verfügbar','Du wurdest aus dem gemeinsamen Plan entfernt oder er wurde gelöscht. Du siehst jetzt wieder deinen eigenen Plan.');
}
async function switchPlan(pid){
  if(dirty){try{await push()}catch(e){}}
  if(unsub){unsub();unsub=null}planId=pid;planMeta=null;dirty=false;
  $('#loading').hidden=false;$('#app').hidden=true;
  await loadPlan();
}
async function handleJoin(){
  let pid=null;try{pid=sessionStorage.getItem('hp.join')}catch(e){}if(!pid||!user)return;
  try{sessionStorage.removeItem('hp.join')}catch(e){}
  if(pid===planId){toast('Du nutzt diesen gemeinsamen Plan schon');return}
  if(pid===user.uid)return;
  try{await user.reload();user=auth.currentUser;await user.getIdToken(true)}catch(e){}
  if(!user.emailVerified){
    if(await ask('Erst E-Mail bestätigen','Um einem gemeinsamen Plan beizutreten, muss die E-Mail-Adresse bestätigt sein. Wir schicken eine E-Mail mit einem Bestätigungslink. Danach den Einladungslink noch einmal öffnen.','Bestätigungs-Mail senden')){
      try{await user.sendEmailVerification();toast('E-Mail ist unterwegs – bitte auch im Spam-Ordner schauen')}catch(err){toast(deErr(err))}}return}
  let d;try{const s=await withTimeout(db.collection('plans').doc(pid).get(),12000);if(!s.exists)throw 0;d=s.data()}
  catch(e){info('Einladung nicht gültig',`Diese Einladung gilt nicht für ${user.email} oder wurde zurückgezogen. Bitte die Person, dich mit genau dieser E-Mail-Adresse einzuladen.`);return}
  const owner=(d.memberEmails||[])[0]||'jemand';
  if(!(d.members||[]).includes(user.uid)){
    if(!await ask('Gemeinsamen Plan öffnen?',`${owner} hat dich zum gemeinsamen Haushaltsplan eingeladen. Danach seht ihr denselben Plan, und Änderungen erscheinen sofort beim anderen. Dein eigener Plan bleibt gespeichert.`,'Beitreten'))return;
    try{await db.runTransaction(async tx=>{const ref=db.collection('plans').doc(pid),s=await tx.get(ref),x=s.data();
      tx.update(ref,{members:[...(x.members||[]),user.uid],memberEmails:[...(x.memberEmails||[]),myMail()],invites:(x.invites||[]).filter(e=>e!==myMail())})})}
    catch(err){info('Beitreten hat nicht geklappt',deErr(err));return}
  }
  await userRef().set({plan:pid});await switchPlan(pid);toast(`Du nutzt jetzt den gemeinsamen Plan von ${owner}`);
}

/* ---------- Konto ---------- */
function renderAcct(){
  const box=$('#acctBox');if(!box)return;
  if(!auth||!user){box.innerHTML='<p class="mut">Ohne Anmeldung (Testmodus) gibt es keine Kontoeinstellungen.</p>';return}
  box.innerHTML=`<p>Angemeldet als <b>${esc(user.email)}</b>${user.emailVerified?' <span class="tag">bestätigt</span>':''}</p>
    ${user.emailVerified?'':'<p class="mut" style="font-size:.9rem">Die E-Mail-Adresse ist noch nicht bestätigt. Das braucht man nur, um einem gemeinsamen Plan beizutreten.</p>'}
    <div class="row2">${user.emailVerified?'':'<button class="btn" id="verMail">Bestätigungs-Mail senden</button>'}<button class="btn" id="pwChange">Passwort ändern</button><button class="btn danger-o" id="accDel">Konto löschen</button></div>`;
}
const cred=pw=>firebase.auth.EmailAuthProvider.credential(user.email,pw);
document.addEventListener('click',async e=>{
  if(e.target.id==='verMail'){try{await user.sendEmailVerification();toast('E-Mail ist unterwegs – bitte auch im Spam-Ordner schauen')}catch(err){toast(deErr(err))}}
  if(e.target.id==='pwChange'){if(await askPw('change',async(old,nw)=>{await user.reauthenticateWithCredential(cred(old));await user.updatePassword(nw)}))toast('Neues Passwort gespeichert')}
  if(e.target.id==='accDel'){
    const shared=isOwner()&&(planMeta&&(planMeta.members||[]).length>1);
    if(shared&&!await ask('Gemeinsamer Plan wird gelöscht','Andere nutzen deinen Plan mit. Wenn du dein Konto löschst, ist der Plan auch für sie weg.','Trotzdem weiter'))return;
    if(await askPw('delete',async old=>{
      await user.reauthenticateWithCredential(cred(old));
      if(unsub){unsub();unsub=null}clearTimeout(pushT);dirty=false;
      if(!isOwner()){try{await leavePlan()}catch(x){}}
      try{await planRef(user.uid).delete()}catch(x){}try{await userRef().delete()}catch(x){}
      try{localStorage.removeItem(cacheKey())}catch(x){}
      await user.delete();
    }))info('Konto gelöscht','Dein Konto und dein Plan wurden gelöscht.');
  }
});

/* ---------- Als App installieren ---------- */
let installEvt=null;
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function renderApp(){
  const box=$('#appBox');if(!box)return;const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(standalone()){box.innerHTML='<p><b>Die App ist installiert.</b> Sie startet über das eigene Symbol und funktioniert auch kurz ohne Internet.</p>';return}
  box.innerHTML=`<p>Mit eigenem Symbol auf dem Desktop oder Handy, ohne Browserleiste – wie ein normales Programm. Am besten im Browser Chrome oder Edge.</p>
    ${installEvt?'<div class="row2"><button class="btn pri" id="instBtn">Als App installieren</button></div>':
    ios?'<p class="mut">Auf iPhone/iPad: unten auf <b>Teilen</b> tippen (Quadrat mit Pfeil) und dann <b>„Zum Home-Bildschirm“</b>.</p>':
    '<p class="mut">Am Laptop: in Chrome oder Edge oben in der Adressleiste auf das Symbol <b>„App installieren“</b> klicken (Bildschirm mit Pfeil) – oder im Menü ⋮ auf <b>„Haushaltsplan installieren“</b>. Am Android-Handy: Menü ⋮ → <b>„App installieren“</b>.</p>'}`;
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;renderApp()});
window.addEventListener('appinstalled',()=>{installEvt=null;renderApp();toast('Installiert – die App hat jetzt ein eigenes Symbol')});
document.addEventListener('click',async e=>{if(e.target.id!=='instBtn'||!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(x){}installEvt=null;renderApp()});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
renderApp();

/* ---------- Anmeldung ---------- */
function showApp(){$('#login').hidden=true;$('#loading').hidden=true;$('#app').hidden=false;$('#tabs').hidden=false;
  renderAll();go(location.hash.slice(1)||'monat',false)}
let lMode='login';
function showLogin(mode='login'){
  $('#app').hidden=true;$('#tabs').hidden=true;$('#loading').hidden=true;$('#acct').hidden=true;$('#login').hidden=false;$('#sampleBar').hidden=true;
  lMode=mode;$('#lErr').textContent='';$('#lOk').textContent='';
  let joinTxt='';try{if(sessionStorage.getItem('hp.join'))joinTxt=' Du wurdest zu einem gemeinsamen Plan eingeladen – bitte mit der E-Mail anmelden oder registrieren, an die die Einladung ging.'}catch(e){}
  const t={login:['Anmelden','Mit E-Mail und Passwort anmelden. Danach bleibt man auf diesem Gerät angemeldet.'+joinTxt,'Anmelden'],
    signup:['Konto erstellen','E-Mail-Adresse eintragen und ein Passwort mit mindestens 8 Zeichen ausdenken.'+joinTxt,'Konto erstellen'],
    forgot:['Passwort vergessen','Die E-Mail eintragen. Dann kommt eine E-Mail mit einem Link, über den man ein neues Passwort setzen kann.','Link schicken']}[mode];
  $('#lT').textContent=t[0];$('#lP').textContent=t[1];$('#lBtn').textContent=t[2];
  $('#lPwBox').hidden=mode==='forgot';$('#lShowBox').hidden=mode==='forgot';$('#lPw2Box').hidden=mode!=='signup';
  $('#lPw').value='';$('#lPw2').value='';$('#lPw').autocomplete=mode==='signup'?'new-password':'current-password';
  $('#lForgot').hidden=mode!=='login';$('#lSignup').hidden=!(signupOn&&mode==='login');$('#lBack').hidden=mode==='login';
  setTimeout(()=>$('#lMail').focus(),30);
}
$('#lShow').onchange=e=>{const t=e.target.checked?'text':'password';$('#lPw').type=t;$('#lPw2').type=t};
$('#lForgot').onclick=()=>showLogin('forgot');$('#lSignupB').onclick=()=>showLogin('signup');$('#lBack').onclick=()=>showLogin('login');
function deErr(e){const c=String(e&&e.code||''),m=String(e&&e.message||e);
  if(/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c))return 'E-Mail oder Passwort stimmt nicht.';
  if(/email-already-in-use/.test(c))return 'Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.';
  if(/weak-password|password-does-not-meet/.test(c))return 'Das Passwort ist zu kurz oder zu einfach.';
  if(/invalid-email/.test(c))return 'Die E-Mail-Adresse ist ungültig.';
  if(/too-many-requests/.test(c))return 'Zu viele Versuche. Bitte ein paar Minuten warten.';
  if(/network-request-failed|unavailable/.test(c)||/timeout/.test(m))return 'Keine Internetverbindung.';
  if(/operation-not-allowed|admin-restricted/.test(c))return 'Anmeldung mit E-Mail ist in Firebase noch nicht eingeschaltet.';
  if(/user-disabled/.test(c))return 'Dieses Konto ist gesperrt.';
  if(/requires-recent-login/.test(c))return 'Bitte einmal ab- und wieder anmelden und es dann noch mal versuchen.';
  if(/permission-denied/.test(c))return 'Keine Berechtigung – sind die neuen Firestore-Regeln veröffentlicht?';
  return m}
$('#lForm').addEventListener('submit',async e=>{e.preventDefault();if(!auth)return;
  const mail=$('#lMail').value.trim(),pw=$('#lPw').value,btn=$('#lBtn');$('#lErr').textContent='';$('#lOk').textContent='';
  if(!/^\S+@\S+\.\S+$/.test(mail)){$('#lErr').textContent='Bitte eine gültige E-Mail-Adresse eintragen.';return}
  if(lMode!=='forgot'&&!pw){$('#lErr').textContent='Bitte das Passwort eintragen.';return}
  if(lMode==='signup'){if(pw.length<8){$('#lErr').textContent='Das Passwort braucht mindestens 8 Zeichen.';return}
    if(pw!==$('#lPw2').value){$('#lErr').textContent='Die beiden Passwörter sind nicht gleich.';return}}
  btn.disabled=true;const old=btn.textContent;btn.textContent='Bitte warten …';
  try{
    if(lMode==='login')await auth.signInWithEmailAndPassword(mail,pw);
    else if(lMode==='signup'){const c=await auth.createUserWithEmailAndPassword(mail,pw);try{await c.user.sendEmailVerification()}catch(x){}}
    else{await auth.sendPasswordResetEmail(mail);$('#lOk').textContent='Wenn es zu dieser E-Mail ein Konto gibt, ist jetzt eine E-Mail unterwegs. Bitte auch im Spam-Ordner nachsehen.'}
  }catch(err){$('#lErr').textContent=deErr(err)}
  finally{btn.disabled=false;btn.textContent=old}
});
$('#logout').onclick=async()=>{if(dirty){await push();if(dirty&&!(await ask('Noch nicht gespeichert','Die letzten Änderungen sind noch nicht online gespeichert. Trotzdem abmelden?','Trotzdem abmelden')))return}
  if(unsub){unsub();unsub=null}try{localStorage.removeItem(cacheKey())}catch(e){}await auth.signOut()};

/* ---------- Plan laden ---------- */
async function loadPlan(){
  $('#loading').textContent='Daten werden geladen …';
  let snap=null,offline=false;
  try{snap=await withTimeout(planRef().get({source:'server'}),12000)}
  catch(e){
    if(e&&e.code==='permission-denied'&&planId!==user.uid){planId=user.uid;try{await userRef().set({plan:user.uid})}catch(x){}return loadPlan()}
    offline=true;
  }
  let d=null;
  if(snap&&snap.exists){planMeta=snap.data();d=parsePlan(planMeta);
    if(planId===user.uid&&!Array.isArray(planMeta.members)){ // alter Stand ohne Mitgliederliste ergänzen
      const fix={members:[user.uid],memberEmails:[myMail()],invites:[]};try{await planRef().update(fix);planMeta={...planMeta,...fix}}catch(x){}}}
  else if(offline){d=readCache();planMeta=null}
  if(offline&&!d){$('#loading').textContent='Keine Verbindung zum Server. Bitte Internet prüfen und die Seite neu laden.';return}
  if(d){S=d}else{S=sample();if(curDesign()!=='standard')S.cfg.design=curDesign();save()} // neues Konto: Beispieldaten
  cache();localRev++;
  setSync(offline?'err':'ok');warn(offline?'Gerade keine Verbindung – angezeigt wird der letzte Stand auf diesem Gerät. Änderungen werden gespeichert, sobald das Internet wieder da ist.':'');
  if(offline)dirty=true;
  showApp();if(!offline)listen();
}
async function enter(u){
  if(user&&user.uid===u.uid&&!$('#app').hidden)return;
  user=u;$('#login').hidden=true;$('#loading').hidden=false;
  $('#acct').hidden=false;$('#logout').title='Angemeldet als '+(u.email||'');
  planId=u.uid;
  try{const us=await withTimeout(userRef().get(),12000);if(us.exists&&us.data().plan)planId=us.data().plan}catch(e){}
  await loadPlan();
  handleJoin();
}
function boot(){
  try{const q=new URLSearchParams(location.search),j=q.get('einladung');if(j){sessionStorage.setItem('hp.join',j);history.replaceState(null,'',location.pathname+location.hash)}}catch(e){}
  if(!auth){ // ohne Konfiguration: lokaler Modus zum Testen
    let d=null;try{d=norm(JSON.parse(localStorage.getItem(KEY)||'null'))}catch(e){}
    S=d||sample();if(!d&&curDesign()!=='standard')S.cfg.design=curDesign();save();
    warn(configured?'Die Login-Bibliothek konnte nicht geladen werden – bitte Internet prüfen.':'Noch kein Login eingerichtet (config.js). Die Daten bleiben nur in diesem Browser.');
    showApp();return}
  $('#loading').hidden=false;
  auth.onAuthStateChanged(u=>{if(u)enter(u);else{if(unsub){unsub();unsub=null}user=null;planId=null;planMeta=null;dirty=false;S=empty();showLogin()}});
}
boot();
}
