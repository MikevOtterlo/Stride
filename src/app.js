
(()=>{'use strict';const $=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`, dayObj=s=>new Date(s+'T12:00:00'), shift=(s,n)=>{let d=dayObj(s);d.setDate(d.getDate()+n);return dateKey(d)}, today=()=>dateKey(new Date()), fmtDate=(s,o={weekday:'long',day:'numeric',month:'long'})=>dayObj(s).toLocaleDateString('nl-NL',o);let KEY='stride-two-v1',cloud=null;let db;try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch{};const exerciseCatalog=["Box squat", "Bulgarian split squat", "Eenarmige dumbbell row", "Eenarmige dumbbell row, gesteund op bankje", "Eenbenige calf raise", "Elastiek pull-apart", "Goblet squat", "Hang power clean", "Lage step-up", "Lage tweebenige pogos", "Onbelaste squat jump", "Pull-up met passende ondersteuning", "squat jump", "Staande dumbbell shoulder press", "Step-up", "Tweebenige calf raise met licht gebogen knieën", "Tweebenige pogos/squatjumps", "Vlak bankdrukken"];let startupWarning='';if(db&&!validBackup(db)){try{let previous=JSON.parse(localStorage.getItem(KEY+'-recovery')||'null');if(validBackup(previous)){db=previous;startupWarning='Beschadigde opslag: vorige veilige versie hersteld.'}else{localStorage.setItem(KEY+'-damaged',JSON.stringify(db));db=null;startupWarning='Beschadigde opslag apart bewaard. Importeer een geldige back-up.'}}catch{db=null;startupWarning='Opslag kon niet worden hersteld.'}}db=db||{paces:{cols:[],rows:[]},trainings:[],weights:[],notified:[],device:uid()};db.device ||=uid();db.notified ||= [];function migrateGeneral(){return false}let editStrength=[],reminderBusy=false;let tableView='pace',weightDate=today(),weightMessage='',weightEdit=null;let trainerMode=new URLSearchParams(location.search).get('trainer')==='1';
try {
  if(new URLSearchParams(location.search).has('auth')&&sessionStorage.getItem('stride-trainer-return')==='1')trainerMode=true;
} catch {}
let team,core,publishing=false;
let tab=trainerMode?'team':'today',selected=today(),editSets=[],editId=null,logId=null,server=false,sw=null;const save=()=>{try{let prior=localStorage.getItem(KEY),next=JSON.stringify(db);if(prior&&prior!==next){try{if(validBackup(JSON.parse(prior)))localStorage.setItem(KEY+'-recovery',prior)}catch{}}localStorage.setItem(KEY,next)}catch{alert('Opslaan in deze browser is niet mogelijk. Maak een back-up.')}syncPush();cloud?.changed()};const getT=id=>db.trainings.find(t=>t.id===id);function paceEstimate(distance,pace){
  const percent=percentNumber(pace);
  let lower,upper;
  for(const row of db.paces.rows){
    const meters=Number(row.distance);
    if(!(meters>0&&Number.isFinite(meters)))continue;
    const raw=row.values?.[pace];
    let seconds=parseTime(raw),derived=false;
    if(!Number.isFinite(seconds)&&percent!==null){
      seconds=parseTime(row.values?.['100%'])*100/percent;
      derived=true;
    }
    if(!Number.isFinite(seconds)||seconds<=0)continue;
    if(meters===distance)return {value:derived?excelTime(seconds):String(raw),estimated:false};
    if(meters<distance&&(!lower||meters>lower.meters))lower={meters,seconds};
    if(meters>distance&&(!upper||meters<upper.meters))upper={meters,seconds};
  }
  const nearest=lower||upper;
  if(!nearest)return null;
  const seconds=lower&&upper
    ?lower.seconds+(upper.seconds-lower.seconds)*(distance-lower.meters)/(upper.meters-lower.meters)
    :nearest.seconds*distance/nearest.meters;
  if(!Number.isFinite(seconds)||seconds<=0)return null;
  return {value:excelTime(seconds),estimated:true};
}
function resolveTarget(s){
  const none={value:'',estimated:false};
  if(s.kind==='minutes')return none;
  if(s.manual?.trim())return {value:s.manual.trim(),estimated:false};
  const meters=Number(s.distance);
  if(!Number.isFinite(meters)||meters<=0||!s.pace)return none;
  const range=String(s.pace).match(/^(\d+(?:[.,]\d+)?)%?\s*[-–]\s*(\d+(?:[.,]\d+)?)%$/);
  if(!range)return paceEstimate(meters,s.pace)||none;
  const ends=range.slice(1).map(p=>paceEstimate(meters,p.replace(',','.')+'%'));
  if(!ends.every(Boolean))return none;
  return {value:ends.map(e=>e.value).sort((a,b)=>parseTime(a)-parseTime(b)).join('–'),estimated:ends.some(e=>e.estimated)};
}
const insights=strideInsights({esc,dayObj,dateKey,shift,fmtDate,today,parseTime:s=>parseTime(s)});const target=s=>resolveTarget(s).value;
function displayTarget(s,log,i){
  const saved=log?.targets?.[i];
  const result=saved!=null?{value:saved,estimated:log.estimatedTargets?.[i]}:resolveTarget(s);
  return (result.estimated?'≈ ':'')+showTime(result.value);
}
const setName=s=>s.kind==='minutes'&&s.label==='Minutenlopen'?(s.reps>1?s.reps+' × ':'')+minuteClock(s.distance)+' min':`${s.reps} × ${s.distance} ${s.kind==='minutes'?'min':'m'}`;const targetNote=s=>s.kind==='minutes'?'Op gevoel':target(s)?(resolveTarget(s).estimated?'schatting per herhaling':'per herhaling'):s.pace?'Afstand/tempo ontbreekt in tabel':'geen streeftijd';const strengthRows=t=>(t.strength||[]).map(s=>`<div class="set"><div><strong>${esc(s.name)}</strong><small>${esc(s.notes)}</small></div><strong class="right">${esc(s.sets)}</strong></div>`).join('');const parseTime=s=>{let v=String(s).trim().replace(',','.');if(!v)return NaN;let parts=v.split(':');if(parts.length===1)return /^\d+(\.\d+)?$/.test(v)?(Number(v)>0&&Number.isFinite(Number(v))?Number(v):NaN):NaN;if(parts.length===2&&/^\d+$/.test(parts[0])&&/^\d+(\.\d+)?$/.test(parts[1])&&Number(parts[1])<60){let n=Number(parts[0])*60+Number(parts[1]);return n>0&&Number.isFinite(n)?n:NaN}return NaN};const showTime=s=>{if(typeof s==='string'&&s.includes('–'))return s.split('–').map(showTime).join(' – ');let n=parseTime(s);if(!Number.isFinite(n))return s||'—';n=Math.round(n*100)/100;let mins=Math.floor(n/60),sec=n%60;let v=Number(sec.toFixed(2)).toString().replace('.',',');return mins?`${mins}:${sec<10?'0':''}${v}`:`${v} s`};const schedule=t=>t.start?new Date(`${t.date}T${t.start}`).getTime()+(Number(t.duration)||0)*60000+(Number(t.delay)||0)*60000:NaN;const sortTs=ts=>[...ts].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));const trainingCard=raw=>renderTrainingCard(saturdaySession(raw,db.importGroup));const renderTrainingCard=t=>`<article class="card ${trainingView==='compact'?'compact-training':''}"><div class="row between"><span class="tag">${esc(t.type)}</span><strong class="status23">${insights.state(KEY,t)}</strong><span class="muted">${t.start?esc(t.start)+' · '+esc(t.duration)+' min':'Tijd nog instellen'}</span></div><h2 style="margin-top:9px">${esc(t.name)}</h2>${trainingView==='compact'?compactTraining(t):trainingDetails(t)}${strengthRows(t)}<div class="row between" style="margin-top:14px"><button class="small" data-edit="${esc(t.id)}">Bewerken</button><button class="${t.log?'':'primary'}" data-log="${esc(t.id)}">${t.log?'✓ Resultaten bekijken':'Training afronden'}</button></div></article>`;
function trainingDetails(t){return `${t.variants?`<p class="variant-indicator">Schema ${t.variant==='u20'?'U18/U20':'Senioren'} · De onderdelen hieronder zijn leidend; originele coachtekst kan beide varianten bevatten.</p>`:''}${t.notes?`<p style="white-space:pre-wrap">${esc(t.notes)}</p>`:''}${t.sets.map((s,i)=>`<div class="set"><div><strong>${esc(setName(s))}</strong><small>${s.label?esc(s.label)+' · ':''}${esc(s.pace||'Op gevoel')}${s.rest?' · Rust '+esc(s.rest):''}</small></div><div class="right"><div class="time">${esc(displayTarget(s))}</div><small>${esc(targetNote(s))}</small></div></div>`).join('')}`;}
let trainingView='detailed';
try{if(localStorage.getItem('stride-training-view')==='compact')trainingView='compact'}catch{}
function trainingViewToggle(){
  return '<div class="training-view-toggle" role="group" aria-label="Trainingsweergave">'+
    [['compact','Compact'],['detailed','Uitgebreid']].map(([value,label])=>
      '<button type="button" data-training-view="'+value+'" aria-pressed="'+(trainingView===value)+'">'+label+'</button>').join('')+
    '</div>';
}
function changeTrainingView(mode){
  if(mode===trainingView||!['compact','detailed'].includes(mode))return;
  trainingView=mode;
  try{localStorage.setItem('stride-training-view',mode)}catch{}
  render();
  document.querySelector('[data-training-view="'+mode+'"]')?.focus({preventScroll:true});
}

function compactSeries(sets){
  // Use the series markers emitted by the importer and explicit series breaks.
  const marker=set=>/^Serie \d+ · loop (\d+)$/i.exec(set.label||'');
  const seriesPause=rest=>/\b(?:seriepauze|sp)\b/i.test(rest||'');
  const sections=[];
  let rows=[];
  for(const set of sets){
    const previous=rows.at(-1);
    if(previous&&(seriesPause(previous.rest)||marker(set)?.[1]==='1'||
        (previous.kind==='minutes')!==(set.kind==='minutes'))){
      sections.push(rows);
      rows=[];
    }
    rows.push(set);
  }
  if(rows.length)sections.push(rows);

  const groups=[];
  for(const [index,section] of sections.entries()){
    const last=section.at(-1);
    const breakAfter=seriesPause(last.rest)?last.rest:'';
    const signature=JSON.stringify(section.map((set,i)=>[
      set.reps,set.distance,set.kind||'run',set.pace||'',target(set),
      marker(set)?'':set.label||'',i===section.length-1&&breakAfter?'':set.rest||''
    ]));
    const previous=groups.at(-1);
    const matchingBreak=previous&&(previous.breakAfter===breakAfter||
      (previous.breakAfter&&!breakAfter&&index===sections.length-1));
    if(previous?.signature===signature&&matchingBreak)previous.count++;
    else groups.push({section,count:1,signature,breakAfter});
  }
  return groups;
}
function compactRunRows(t,section){
  const lines=String(t.notes||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const runs=t.sets.filter(s=>s.kind!=='minutes');
  const names=new Map(), starts=new Set();
  let pos=0;
  for(let i=0;i<lines.length;i++){
    const p=parseRunLine(lines[i].replace(/[–—]/g,'-'));
    if(!p||p.kind!=='run')continue;
    const prev=(lines[i-1]||'').replace(/^[•*]\s*|:$/g,'').trim();
    const heading=/^[\p{L}][\p{L} '’()-]{0,40}$/u.test(prev)&&!/^(?:pauze|rust|warming|inlopen|uitlopen|algemeen|kern|training|hele groep|baantraining|korte sprint|lange sprint|maandag|woensdag|zaterdag)\b/i.test(prev)?prev:'';
    const single=p.dist.length===1&&Number(runs[pos]?.reps)===p.count;
    const n=single?1:p.dist.length*p.count;
    const part=runs.slice(pos,pos+n);
    if(part.length!==n||!part.every((s,j)=>Number(s.distance)===p.dist[j%p.dist.length]&&Number(s.reps)===(single?p.count:1)&&(s.pace||'')===p.pace)){pos=-1;break}
    starts.add(part[0]);
    for(const s of part)names.set(s,heading);
    pos+=n;
  }
  if(pos!==runs.length){names.clear();starts.clear()}
  const rows=[];
  for(const s of section){
    const name=names.get(s)||(/^Serie \d+ · loop \d+$/i.test(s.label||'')?'':s.label||'');
    const prior=rows.at(-1);
    if(!prior||starts.has(s)||prior.name!==name||prior.pace!==s.pace||s.reps>1||prior.reps>1)
      rows.push({name,pace:s.pace,reps:s.reps,parts:[]});
    rows.at(-1).parts.push(s.distance);
  }
  if(rows.length===1&&!rows[0].name)return '';
  return '<div class="stride-run-rows">'+rows.map(r=>'<div class="stride-run-row">'+
    (r.name?'<span>'+esc(r.name)+'</span>':'')+'<strong>'+esc((r.reps>1?r.reps+' × ':'')+r.parts.join('–')+' m')+'</strong>'+
    (r.pace?'<span>'+esc(r.pace)+'</span>':'')+'</div>').join('')+'</div>';
}
function compactTraining(t){
  if(!t.sets.length){
    if(/^minutenlopen\b/im.test(t.notes||''))return trainingDetails(t);
    return t.notes||t.variants?'<details class="training-disclosure"><summary>Bekijk trainingsinstructies</summary>'+trainingDetails(t)+'</details>':'';
  }
  const summaries=compactSeries(t.sets).map(({section,count,breakAfter})=>{
    const unit=section[0].kind==='minutes'?'min':'m';
    const parts=section.map(set=>unit==='min'&&set.label==='Minutenlopen'?(set.reps>1?set.reps+' × ':'')+minuteClock(set.distance):set.reps>1?set.reps+' × '+set.distance:String(set.distance));
    const sequence=unit==='min'&&parts.length>1&&new Set(parts).size===1?parts.length+' × '+parts[0]+' min':parts.length===1?parts[0]+' '+unit:parts.join('–')+' '+unit;
    const label=(unit==='min'&&section[0].label==='Minutenlopen'?'Minutenlopen · ':'')+(count>1?count+' × ('+sequence+')':sequence);
    const paces=new Set(section.map(set=>set.pace||''));
    const uniformPace=paces.size===1?section[0].pace:'';
    const targets=new Map();
    for(const set of section){
      if(unit==='min')continue;
      const pace=set.pace||'';
      const time=displayTarget(set);
      targets.set(JSON.stringify([set.distance,pace,time]),{distance:set.distance,pace,time});
    }
    const pauses=new Set(section.slice(0,breakAfter||unit==='min'&&section.length>1&&!section.at(-1).rest?-1:undefined).map(set=>set.rest||''));
    const rest=pauses.size>1&&[...pauses].some(Boolean)?'Wisselende pauzes. Bekijk de herhalingen.':
      [...pauses][0]||'';
    const pausesHtml=[rest,breakAfter].filter(Boolean).map(value=>'<li>'+esc(value)+'</li>').join('');
    const targetHtml=[...targets.values()].map(({distance,pace,time})=>
      '<div><dt>'+esc(distance)+' m'+(paces.size>1?' · '+esc(pace||'Op gevoel'):'')+
      '</dt><dd>'+esc(time)+'</dd></div>').join('');
    const runRows=unit==='m'&&count===1?compactRunRows(t,section):'';
    return '<div class="compact-series">'+(runRows||('<h3>'+esc(label)+'</h3>'+
      (uniformPace?'<span class="compact-pace">'+esc(uniformPace)+'</span>':'')))+
      (targetHtml?'<h4>Streeftijden</h4><dl>'+targetHtml+'</dl>':'')+
      (pausesHtml?'<ul class="compact-pauses">'+pausesHtml+'</ul>':'')+'</div>';
  }).join('');
  return summaries+'<details class="training-disclosure"><summary>Bekijk alle herhalingen</summary>'+
    trainingDetails(t)+'</details>';
}

function validTime(v){if(typeof v!=='string'&&typeof v!=='number')return false;let s=String(v).trim().replace(',','.');if(!s)return true;if(/^\d+(?:\.\d+)?$/.test(s))return Number.isFinite(+s)&&+s>0;let m=s.match(/^(\d+):(\d+(?:\.\d+)?)$/);return !!m&&+m[2]<60&&Number.isFinite(+m[1]*60+ +m[2])&&+m[1]*60+ +m[2]>0}
function calendarRaces() {
  const planned = db.trainings.filter(t=>t.type==='Wedstrijd');
  const byId = new Map(planned.map(t=>['training:'+t.id,t]));
  const saved = (db.races||[]).map(meet=>{
    const training=byId.get(meet.id);
    return training?{...meet,date:training.date,time:training.start,fromPlanning:true}:meet;
  });
  const known = new Set(saved.map(meet=>meet.id));
  for (const t of planned) {
    const id = 'training:'+t.id;
    if (known.has(id)) continue;
    const event = [...new Set(t.sets.filter(s=>s.kind!=='minutes').map(s=>s.distance+' m'))].join(' / ');
    saved.push({id,date:t.date,name:(t.name.trim()||'Wedstrijd').slice(0,120),time:t.start,place:'',
      event:event.slice(0,120)||'Onderdeel nog niet ingevuld',fromPlanning:true,missingEvent:!event});
  }
  return saved;
}
function validMeet(meet) {
  return !!meet && typeof meet.id==='string' && !!meet.id && typeof meet.date==='string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(meet.date) && !isNaN(dayObj(meet.date)) && dateKey(dayObj(meet.date))===meet.date &&
    ['name','event'].every(key=>typeof meet[key]==='string'&&!!meet[key].trim()&&meet[key].length<=120) &&
    typeof meet.place==='string'&&meet.place.length<=120&&typeof meet.time==='string' &&
    (meet.time===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(meet.time));
}
function validBackup(x){try{let obj=o=>o&&typeof o==='object'&&!Array.isArray(o),str=v=>typeof v==='string',date=v=>str(v)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(dayObj(v))&&dateKey(dayObj(v))===v,num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,unique=a=>new Set(a).size===a.length,arr=(v,limit)=>Array.isArray(v)&&v.length<=limit,txt=v=>v==null||str(v),safeCol=c=>str(c)&&c.trim()&&c.length<=100&&!['__proto__','constructor','prototype'].includes(c);let sets=a=>arr(a,1000)&&a.every(s=>obj(s)&&num(s.reps,1,100)&&Number.isInteger(s.reps)&&num(s.distance,0.01,100000)&&(!s.kind||['run','minutes'].includes(s.kind))&&['pace','rest','manual','label'].every(k=>txt(s[k]))&&validTime(s.manual??''));let strength=a=>arr(a,200)&&a.every(s=>obj(s)&&str(s.name)&&s.name.trim()&&str(s.sets)&&txt(s.notes));if(!obj(x)||!obj(x.paces)||!arr(x.paces.cols,200)||!x.paces.cols.every(safeCol)||!unique(x.paces.cols)||!arr(x.paces.rows,2000)||!x.paces.rows.every(r=>obj(r)&&num(r.distance,0.01,100000)&&obj(r.values)&&Object.entries(r.values).every(([k,v])=>x.paces.cols.includes(k)&&validTime(v)))||!unique(x.paces.rows.map(r=>r.distance))||!arr(x.trainings,10000)||!unique(x.trainings.map(t=>t?.id)))return false;for(let t of x.trainings){if(!obj(t)||!str(t.id)||!t.id||!str(t.name)||!date(t.date)||!str(t.start)||!(t.start===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(t.start))||!num(t.duration,1,1440)||!num(t.delay??5,0,1440)||!str(t.type)||!txt(t.notes)||!sets(t.sets)||!strength(t.strength??[]))return false;if(t.strengthDate!=null&&(!date(t.strengthDate)||!['general','u20'].includes(t.strengthGroup)))return false;if(t.variants&&(!obj(t.variants)||!sets(t.variants.general)||!sets(t.variants.u20)||!['general','u20'].includes(t.variant)))return false;if(t.log&&(!obj(t.log)||!str(t.log.feeling)||!arr(t.log.times,1000)||!t.log.times.every(r=>arr(r,100)&&r.every(validTime))||!txt(t.log.comment)||!txt(t.log.completed)||!(t.log.strength==null||arr(t.log.strength,200)&&t.log.strength.every(txt))||!(t.log.targets==null||arr(t.log.targets,1000)&&t.log.targets.every(txt))))return false}if(x.weights!=null&&(!arr(x.weights,100000)||!unique(x.weights.map(w=>w?.id))||!x.weights.every(w=>obj(w)&&str(w.id)&&str(w.exercise)&&date(w.date)&&num(w.sets,1,100)&&Number.isInteger(w.sets)&&num(w.reps,1,10000)&&Number.isInteger(w.reps)&&['kg','assist','body','band'].includes(w.mode)&&(!['kg','assist'].includes(w.mode)||num(w.kg,0,1000))&&txt(w.note)&&txt(w.created)&&txt(w.trainingId)&&(w.exerciseIndex==null||num(w.exerciseIndex,0,199)))))return false;if(x.races!=null&&(!arr(x.races,1000)||!x.races.every(validMeet)||!unique(x.races.map(meet=>meet.id))))return false;return true}catch{return false}}
function restoreBackup(x){if(!validBackup(x))throw Error('Ongeldige of beschadigde back-up. Je huidige gegevens zijn niet gewijzigd.');db={...x,device:db.device,weights:x.weights||[],notified:[]};importGroup=db.importGroup==='u20'?'u20':'general';save();render()}

// Training schedule import: deterministic, local parsing; preserve all original instructions.
let importDraft=[],importMessages=[],importBusy=false,importYear=new Date().getFullYear(),importGroup=db.importGroup==='u20'?'u20':'general',importToken=0,variantMessage='';
const monthNames=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const weekdays='maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|ma|di|wo|do|vr|za|zo';
function dateHeading(line,year){let s=line.trim().replace(/^[-•]\s*/,''), m=s.match(new RegExp('^(?:(?:'+weekdays+')\\.?[ ,]+)?(\\d{1,2})\\s+('+monthNames.join('|')+'|jan|feb|mrt|apr|jun|jul|aug|sep|okt|nov|dec)\\.?(?:\\s+(20\\d{2}))?(?=$|[\\s:–-])','i'));let y,mo,d;if(m){d=+m[1];mo=m[2].toLowerCase()==='mrt'?3:monthNames.findIndex(n=>n.startsWith(m[2].toLowerCase()))+1;y=+(m[3]||year)}else{m=s.match(new RegExp('^(?:(?:'+weekdays+')\\.?[ ,]+)?(?:(20\\d{2})[-/](\\d{1,2})[-/](\\d{1,2})|(\\d{1,2})[-/.](\\d{1,2})(?:[-/.](20\\d{2}|\\d{2}))?)(?=$|[\\s:–-])','i'));if(!m)return null;if(/^\s*-\s*\d/.test(s.slice(m[0].length)))return null;if(/^(?:\s*[-–:]?\s*)(?:min(?:uten)?\b|m\b|%)/i.test(s.slice(m[0].length)))return null;if(m[1]){y=+m[1];mo=+m[2];d=+m[3]}else{d=+m[4];mo=+m[5];y=m[6]?+m[6]+(m[6].length===2?2000:0):year}}let date=`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(!mo||!d||isNaN(dayObj(date))||dateKey(dayObj(date))!==date)return null;return {date,tail:s.slice(m[0].length).trim().replace(/^[:–-]\s*/,'')}}
const cleanLine=s=>String(s).replace(/[\u200b\u200e\u00ad]/g,'').replace(/\u00a0/g,' ').replace(/[‐‑‒–—−]/g,'-').trim();
const possibleDateHeading = new RegExp('^(?:(?:'+weekdays+')\\.?[ ,]+)?(?:\\d{1,2}\\s+(?:'+monthNames.join('|')+'|jan|feb|mrt|apr|jun|jul|aug|sep|okt|nov|dec)\\b|\\d{1,4}[-/.]\\d{1,2}[-/.]\\d{2,4}\\b)','i');
function splitSchedule(lines,year,invalidDates){let out=[],cur=null,week='',previousMonth=0,baseYear=year;for(let item of lines){if(typeof item==='string')item={text:item};let s=cleanLine(item.text||'');if(item.strength){if(cur)cur.strength.push(...item.strength);continue}if(!s)continue;if(/^week\s+(?:\d+\b|licht\b|gemiddeld\b|middelzwaar\b|zwaar\b)/i.test(s)){week=s;cur=null;continue}let h=dateHeading(s,baseYear);if(h){let mo=+h.date.slice(5,7);if(previousMonth===12&&mo===1&&!/20\d{2}/.test(s)){baseYear++;h=dateHeading(s,baseYear)}previousMonth=mo;cur={date:h.date,week,heading:h.tail,lines:[],strength:[]};out.push(cur);continue}if(possibleDateHeading.test(s)){invalidDates.push(s);cur=null;continue}if(cur)cur.lines.push(s)}return out}
function pct(text){let m=text.match(/(?:\b(\d{2,3}(?:[.,]\d+)?)\s*%?\s*-\s*(\d{2,3}(?:[.,]\d+)?)\s*%|\b(\d{2,3}(?:[.,]\d+)?)\s*%)/);if(!m||/max\.?\s*\d/i.test(text))return '';let a=(m[1]||m[3]).replace(',','.');return m[2]?a+'–'+m[2].replace(',','.')+'%':a+'%'}
function minuteClock(n){
 const seconds=Math.round(Number(n)*60);
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function clockSeries(line){
 const m=cleanLine(line).match(/^(?:(\d+)\s*[x×]\s*)?(\d{1,3}[:.][0-5]\d(?:\s*-\s*\d{1,3}[:.][0-5]\d)+)\s*(?:min(?:uten)?)?$/i);
 if(!m)return null;
 const count=Number(m[1]||1),dist=m[2].split('-').map(x=>{const [a,b]=x.split(/[.:]/).map(Number);return a+b/60});
 if(!count||count*dist.length>200||dist.some(n=>n<=0||n>180))return null;
 return {count,inner:1,dist,kind:'minutes',pace:'',label:'Minutenlopen',tail:''};
}
function saturdaySession(t,group){
 if(!t||!t.notes||!t.date||dayObj(t.date).getDay()!==6||!/^minutenlopen\b/im.test(t.notes)||t.log||t.minuteEdited||t.sets?.some(s=>s.kind!=='minutes'||s.manual||s.pace))return t;
 const b={date:t.date,heading:'',week:'',lines:t.notes.split('\n').map(cleanLine),strength:[]};
 const a=convertSchedule(b,'general'),y=convertSchedule(b,'u20');
 const variant=t.variant||group||'general',parsed=variant==='u20'?y:a;
 if(!parsed.sets.length||parsed.sets.some(s=>s.kind!=='minutes'))return t;
 if(t.sets?.length&&(t.sets.length!==parsed.sets.length||t.sets.some((s,i)=>s.distance!==parsed.sets[i].distance||s.reps!==1||s.rest&&s.rest!==parsed.sets[i].rest)))return t;
 return {...t,sets:parsed.sets,...(y.altUsed?{variants:{general:a.sets,u20:y.sets},variant}:{})};
}
function parseRunLine(line){let s=line.replace(/^[•*]\s*/,'').trim();if(/^\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*min(?:uten)?\s*(?:hp\b|sp\b|herhalingspauze|seriepauze|rust\b|pauze\b|wandel)/i.test(s))return null;if(/^(?:algemene|warming|inlopen|uitlopen|cooling|versnellingslopen|loopscholing|dribbel|wandel|rust|pauze)/i.test(s)||/versnell(?:en|ing)|gestrekte benenloop/i.test(s))return null;
let m=s.match(/^(?:(\d+)\s*[x×]\s*)?((?:\d+\s*-\s*)+\d+|\d+)\s*m\b(?!in)(.*)$/i);if(m){let count=+(m[1]||1),dist=m[2].split('-').map(Number),tail=m[3].trim();if(count>100||dist.some(x=>x<1||x>100000)||count*dist.length>200)return null;return {count,dist,kind:'run',pace:pct(tail),label:tail.replace(/^(?:op\s+)?\d+(?:[.,]\d+)?\s*%?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*%\s*/,'').trim(),tail}}
m=s.match(/^(?:(\d+)\s*[x×]\s*)?(?:(\d+)\s*[x×]\s*)?((?:\d+(?:[.,]\d+)??\s*-\s*)*\d+(?:[.,]\d+)?)\s*min(?:uten)?\b(.*)$/i);if(m&&(m[1]||m[2]||m[3].includes('-'))){let count=+(m[1]||1),inner=+(m[2]||1),dist=m[3].split('-').map(x=>Number(x.trim().replace(',','.')));if(count*inner*dist.length>200||dist.some(x=>!x||x>180))return null;return {count,inner,dist,kind:'minutes',pace:'',label:'Minutenlopen',tail:m[4]}}return null}
function convertSchedule(block,group){let lines=block.lines,sets=[],strength=[...block.strength],notes=[...lines], hp='',sp='';for(let l of lines){let h=l.match(/(\d+(?:\s*-\s*\d+)?)\s*min\s*(?:hp|herhalingspauze)/i),s=l.match(/(\d+(?:\s*-\s*\d+)?)\s*min\s*(?:sp|seriepauze)/i);if(h)hp=h[1]+' min herhalingspauze';if(s)sp=s[1]+' min seriepauze'}
// Strength rows in plain text/CSV: use explicitly separated cells, never guess exercises from prose.
for(let l of lines){let c=l.split(/\t|\s*\|\s*|;/).map(s=>s.trim());if(c.length>=2&&/\d\s*[x×]\s*\d|\d+\s*setjes/i.test(c[1])&&!/^oefening/i.test(c[0]))strength.push({name:c[0],sets:c[1],notes:c.slice(2).join(' · ')})}
let parsed=[],alternative=false,altUsed=false,minutesMode=false,unrecognized=[];for(let l of lines){if(/^U\s*(?:18|20)\b/i.test(l)){alternative=true;continue}if(/^minutenlopen/i.test(l)){minutesMode=true;alternative=false;continue}let p=(minutesMode&&clockSeries(l))||parseRunLine(l);if(!p){if(/\d\s*[x×]\s*\d/i.test(l)&&!strength.length&&!/versnell|warming|inlopen/i.test(l)&&!l.includes('hp'))unrecognized.push(l);continue}p.alt=alternative;p.minutesMode=minutesMode;parsed.push(p);alternative=false}
// Alternate age prescription replaces the preceding matching type of session, inheriting its explicitly stated intensity.
let main=[];for(let p of parsed){if(p.alt){if(group==='u20'){let idx=main.findLastIndex(x=>x.kind===p.kind&&x.minutesMode===p.minutesMode);if(idx>=0){let prior=main[idx];p.pace=p.pace||prior.pace;main[idx]=p}else main.push(p);altUsed=true}}else main.push(p)}
const minuteLines=lines.slice(Math.max(0,lines.findIndex(l=>/^minutenlopen/i.test(l))));
const minutePause=minuteLines.map(l=>l.match(/(?:rust is\s*)?(\d+(?:[.,]\d+)?)\s*min(?:uten)?\s*(?:hp\s*)?wandel/i)).find(Boolean);
const minuteSeries=minuteLines.map(l=>l.match(/(\d+)\s*min(?:uten)?\s*(?:sp|seriepauze)\b/i)).find(Boolean);
for(let p of main){let walk=p.tail.match(/(\d+(?:[.,]\d+)?)\s*min\s*(?:wandel|rust|pauze)/i);let generalWalk=minutePause||lines.map(l=>l.match(/(?:rust is\s*)?(\d+(?:[.,]\d+)?)\s*min\s*wandel/i)).find(Boolean);let rests=p.kind==='minutes'?(walk||generalWalk?`${(walk||generalWalk)[1]} min wandelpauze`:''):hp;let inner=p.inner||1;for(let serie=0;serie<p.count;serie++){let ds=Array.from({length:inner},()=>p.dist).flat();if(ds.length===1&&p.count>1&&p.kind==='run'&&!sp){if(serie===0)sets.push({reps:p.count,distance:ds[0],pace:p.pace,rest:rests,manual:'',label:p.label,kind:p.kind});break}for(let j=0;j<ds.length;j++){let end=j===ds.length-1,moreRuns=main.slice(main.indexOf(p)+1).some(x=>x.kind==='run'),rest=p.kind==='minutes'&&end&&serie===p.count-1&&p.minutesMode?'':p.kind==='minutes'&&end&&p.count>1&&(inner>1||p.dist.length>1)&&minuteSeries?(serie<p.count-1?minuteSeries[1]+' min seriepauze':''):end&&p.kind==='run'&&sp?(serie<p.count-1||moreRuns?sp:''):rests;sets.push({reps:1,distance:ds[j],pace:p.pace,rest,manual:'',label:p.label|| (p.count>1?`Serie ${serie+1} · loop ${j+1}`:''),kind:p.kind})}}}
let isStrength=strength.length>0||/^(?:\s*\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?\s*)?kracht(?:training)?\b/i.test(block.heading)||/^kracht(?:training)?\s*:?$/i.test(lines[0]||''), type=isStrength?'Kracht':/sprintheuvel|slepen|pogos/i.test(lines.join(' '))?'Korte sprint':'Baantraining';let tm=block.heading.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/),start=tm?`${tm[1].padStart(2,'0')}:${tm[2]}`:'';let name=block.heading.replace(/\b\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?\b/g,'').replace(/^hele groep$/i,'').trim()||type;let duration=90;let timeRange=block.heading.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);if(timeRange){let n=(+timeRange[3]*60+ +timeRange[4])-(+timeRange[1]*60+ +timeRange[2]);if(n>0&&n<=1440)duration=n}let warnings=[];if(!sets.length&&!strength.length)warnings.push('Geen gestructureerde onderdelen herkend; controleer de originele instructies.');if(unrecognized.length)warnings.push('Niet alle onderdelen konden worden gestructureerd.');if(!start)warnings.push('Starttijd ontbreekt; melding nog niet gepland.');if(sets.some(s=>s.pace&&!target(s)))warnings.push('Een of meer streeftijden ontbreken in je tempotabel.');return {id:uid(),date:block.date,name:(block.week?block.week+' · ':'')+name,type,start,duration,delay:5,notes:[block.heading,...notes].filter(Boolean).join('\n'),sets,strength,log:null,warnings,altUsed}}
function variantSignature(sets){return JSON.stringify((sets||[]).map(s=>[Number(s.reps),Number(s.distance),s.kind||'run',s.pace||'',s.rest||'',s.manual||'',s.label||'']))}
function parseSchedule(lines,year=importYear,group=importGroup){const invalidDates=[];const blocks=splitSchedule(lines,year,invalidDates);for(const line of invalidDates)importMessages.push('Datum niet herkend: '+line+'. Controleer deze regel en de bijbehorende training vóór het toevoegen.');return blocks.map(b=>{let general=convertSchedule(b,'general'),youth=convertSchedule(b,'u20'),t=group==='u20'?youth:general;if(youth.altUsed&&variantSignature(general.sets)!==variantSignature(youth.sets)){t.variants={general:general.sets,u20:youth.sets};t.variant=group}return t}).filter(t=>t.notes||t.sets.length||t.strength.length)}
function strengthDateFor(t) {
  if(t.type!=='Kracht'||t.manualStrengthDate)return null;
  const date=t.strengthDate||t.date;
  return [2,5].includes(dayObj(date).getDay())?date:null;
}
function strengthSchedule(t,group) {
  const date=strengthDateFor(t);
  if(!date)return t;
  return {...t,strengthDate:date,strengthGroup:group,date:group==='u20'&&dayObj(date).getDay()===5?shift(date,-1):date};
}
function isScheduled(t) {
  return t.type!=='Kracht'||t.strengthGroup!=='u20'||dayObj(t.strengthDate).getDay()!==2;
}
function scheduledTrainings(){return db.trainings.filter(isScheduled)}
function draftChoiceCount(){
  return importDraft.filter(t=>t.chosen&&isScheduled(t)&&!alreadyImported(t)).length;
}
function refreshVariantWarnings(t){t.warnings=(t.warnings||[]).filter(w=>w!=='Een of meer streeftijden ontbreken in je tempotabel.'&&w!=='Geen gestructureerde onderdelen herkend; controleer de originele instructies.');if(!t.sets.length&&!t.strength.length)t.warnings.push('Geen gestructureerde onderdelen herkend; controleer de originele instructies.');if(t.sets.some(s=>s.pace&&!target(s)))t.warnings.push('Een of meer streeftijden ontbreken in je tempotabel.')}
function applyVariant(t,group){if(!t.variants?.[group]||t.variant===group)return false;t.sets=t.variants[group].map(s=>({...s}));t.variant=group;t.altUsed=group==='u20';if('warnings'in t)refreshVariantWarnings(t);return true}
function recoverVariants(t){if(t.variants||t.type==='Kracht'||typeof t.notes!=='string'||!/(?:^|\n)U\s*(?:18|20)\b/i.test(t.notes))return;let b={date:t.date,heading:'',week:'',lines:t.notes.split('\n').map(cleanLine),strength:[]};let a=convertSchedule(b,'general'),y=convertSchedule(b,'u20');if(!y.altUsed||variantSignature(a.sets)===variantSignature(y.sets))return;let sig=variantSignature(t.sets),group=sig===variantSignature(a.sets)?'general':sig===variantSignature(y.sets)?'u20':null;if(group){t.variants={general:a.sets,u20:y.sets};t.variant=group}}
function setImportVariant(group){
  if(importBusy||!['general','u20'].includes(group))return;
  importGroup=group;
  importDraft=sortTs(importDraft.map(t=>{
    applyVariant(t,group);
    return trainerMode?t:strengthSchedule(t,group);
  }));
  if(!trainerMode){
    db.importGroup=group;
    variantMessage=switchPlanningVariant(group);
    save();
  }
  render();
  document.querySelector(`[data-variant="${group}"]`)?.focus();
}
function switchPlanningVariant(group){
  let changed=0, skipped=0, conflicts=0;
  const logged=new Set(weightRecords().map(w=>w.trainingId));
  for(const [index,t] of db.trainings.entries()){
    recoverVariants(t);
    const runningChange=t.variants?.[group]&&t.variant!==group;
    const next=strengthSchedule(t,group);
    const datesChanged=next.date!==t.date||isScheduled(next)!==isScheduled(t);
    if(!runningChange&&!datesChanged)continue;
    if(t.log||logged.has(t.id)||(runningChange&&variantSignature(t.sets)!==variantSignature(t.variants[t.variant]))){
      skipped++;
      continue;
    }
    if(datesChanged&&isScheduled(next)&&collision(next)){
      conflicts++;
      continue;
    }
    if(datesChanged)db.notified=db.notified.filter(id=>id!==t.id);
    if(runningChange)applyVariant(next,group);
    db.trainings[index]=next;
    changed++;
  }
  const label=group==='u20'?'U18/U20':'Senioren';
  const notice=changed?`Planning aangepast naar ${label}.`:`${label} geselecteerd. Geen trainingen verplaatst of aangepast.`;
  return notice+
    (skipped?' Afgeronde of gewijzigde trainingen blijven staan.':'')+
    (conflicts?' Het nieuwe tijdstip is al bezet voor een of meer trainingen.':'');
}

async function readDocx(file){let zip=await JSZip.loadAsync(await file.arrayBuffer());let f=zip.file('word/document.xml');if(!f)throw Error('Geen geldig Word-document.');let xml=new DOMParser().parseFromString(await f.async('string'),'application/xml'),body=xml.getElementsByTagNameNS('*','body')[0];if(!body)throw Error('Word-document kan niet worden gelezen.');let content=node=>Array.from(node.getElementsByTagNameNS('*','t')).map(x=>x.textContent).join('');let out=[];for(let node of body.children){if(node.localName==='p')out.push(content(node));else if(node.localName==='tbl'){let rows=Array.from(node.children).filter(x=>x.localName==='tr').map(r=>Array.from(r.children).filter(x=>x.localName==='tc').map(c=>Array.from(c.getElementsByTagNameNS('*','p')).map(content).join(' ').trim()));if(rows[0]?.[0]?.match(/oefening/i)&&rows[0].length>=2){out.push({strength:rows.slice(1).filter(r=>r[0]&&r[1]).map(r=>({name:r[0],sets:r[1],notes:r.slice(2).join(' · ')}))})}else for(let r of rows)out.push(r.join(' | '))}}return out}
async function readPdf(file){if(server){try{let r=await fetch('/api/import-pdf',{method:'POST',headers:{'Content-Type':'application/pdf'},body:file});if(r.ok){let x=await r.json();if(x.text?.trim())return x.text.split(/\r?\n|\f/)}}catch{}}let pdfjs;try{pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs'}catch{throw Error('PDF-lezer niet bereikbaar. Gebruik internet, de gehoste app of plak de tekst uit de PDF.')}let pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;let lines=[];try{for(let i=1;i<=pdf.numPages;i++){let p=await pdf.getPage(i),c=await p.getTextContent(),line='',y=null;for(let item of c.items){if(!('str'in item))continue;let nextY=item.transform?.[5];if(y!==null&&Math.abs(nextY-y)>3&&line){lines.push(line);line=''}line+=(line?' ':'')+item.str;y=nextY;if(item.hasEOL&&line){lines.push(line);line='';y=null}}if(line)lines.push(line)}if(!lines.join('').trim())throw Error('Deze PDF bevat geen leesbare tekst (mogelijk een scan).');return lines}finally{await pdf.destroy()}}
// Local workbook reader: XLSX (OOXML) and common BIFF8 XLS workbooks. Cached formula results only.
const cellText=v=>v==null?'':String(v).trim();
function percentNumber(v,allowBare=false){let s=cellText(v).replace(',','.');if(!/^\d+(?:\.\d+)?%?$/.test(s)||(!allowBare&&!s.endsWith('%')))return null;let n=parseFloat(s);if(allowBare&&!s.endsWith('%')&&n>0&&n<=1)n*=100;return n>0&&n<=100?Math.round(n*1e8)/1e8:null}
function distanceNumber(v){let s=cellText(v).replace(/\s*(?:m|meter)$/i,'').replace(',','.');return /^\d+(?:\.\d+)?$/.test(s)&&+s>0&&+s<=100000?+s:null}
function paceSeconds(value){
 const raw=String(value??'').trim();
 const minutes=raw.match(/^(\d+(?:[.,]\d+)?)\s*min(?:uut|uten|\.)?$/i);
 if(minutes){const seconds=Number(minutes[1].replace(',','.'))*60;return seconds>0&&Number.isFinite(seconds)?String(Number(seconds.toPrecision(14))).replace('.',','):raw}
 const clock=raw.match(/^(\d+)\s*:\s*(\d{1,2})(?:[.,](\d+))?$/);
 if(!clock||Number(clock[2])>=60)return raw;
 const total=Number(clock[1])*60+Number(clock[2]);
 if(!Number.isSafeInteger(total))return raw;
 const fraction=(clock[3]||'').replace(/0+$/,'');
 return String(total)+(fraction?','+fraction:'');
}
function excelTime(v){if(typeof v==="string")v=paceSeconds(v);if(v==null||v==='')return '';if(!validTime(v))throw Error('Ongeldige tijd in Excel: '+cellText(v));let t=parseTime(v);return Math.round((t+Number.EPSILON)*100)/100>0?(Math.round((t+Number.EPSILON)*100)/100).toFixed(2):String(t)}
function paceFromGrid(grid){
 for(let i=0;i<grid.length;i++){let row=grid[i]||[];for(let j=0;j<row.length;j++){let h=cellText(row[j]);
 if(/^(?:%|percentage|intensiteit|tempo\s*\(%\))$/i.test(h)){let distances=[];for(let k=j+1;k<row.length;k++){let d=distanceNumber(row[k]);if(d!==null)distances.push([k,d])}if(!distances.length)continue;let cols=[],rows=distances.map(([,distance])=>({distance,values:{}}));for(let l=i+1;l<grid.length;l++){let p=percentNumber(grid[l]?.[j],true);if(p===null)break;let c=p+'%';if(cols.includes(c))throw Error('Dubbel percentage in Excel.');cols.push(c);distances.forEach(([k],n)=>rows[n].values[c]=excelTime(grid[l]?.[k]))}if(cols.length&&cols.includes('100%'))return {cols,rows};}
 if(/^(?:afstand(?:\s*\(m\))?|distance|distanz|meters?)$/i.test(h)){let columns=[];for(let k=j+1;k<row.length;k++){let p=percentNumber(row[k],true);if(p!==null)columns.push([k,p+'%'])}if(!columns.length)continue;let cols=columns.map(x=>x[1]),rows=[];for(let l=i+1;l<grid.length;l++){let d=distanceNumber(grid[l]?.[j]);if(d===null)break;rows.push({distance:d,values:Object.fromEntries(columns.map(([k,c])=>[c,excelTime(grid[l]?.[k])]))})}if(rows.length)return {cols,rows};}
 }}return null}
function recalculatePace(row,cols){let base=parseTime(row.values['100%']);for(let c of cols){let p=percentNumber(c);if(p!==null&&p!==100)row.values[c]=Number.isFinite(base)?excelTime(base/(p/100)):''}}
const defaultPaceCols=()=>Array.from({length:15},(_,i)=>(65+i*2.5)+'%');
async function readWorkbook(file){if(file.size>15*1024*1024)throw Error('Maximaal 15 MB per bestand.');let buf=await file.arrayBuffer(),bytes=new Uint8Array(buf);if(bytes[0]===0x50&&bytes[1]===0x4b)return readXlsx(buf);if(bytes[0]===0xd0&&bytes[1]===0xcf)return readXls(buf);throw Error('Geen geldig Excel-bestand. Sla het opnieuw op als .xlsx.');}
async function readXlsx(buf){let zip=await JSZip.loadAsync(buf);let xml=async path=>{let f=zip.file(path);if(!f)throw Error('Excel-onderdeel ontbreekt: '+path);let s=await f.async('string');if(s.length>30e6)throw Error('Excel-onderdeel te groot.');let d=new DOMParser().parseFromString(s,'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('Ongeldige Excel XML.');return d};let all=(d,n)=>Array.from(d.getElementsByTagNameNS('*',n));let wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels'),mapping=new Map(all(rels,'Relationship').map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));let ss=zip.file('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(x=>all(x,'t').map(t=>t.textContent).join('')):[];let formats=[],custom=new Map();if(zip.file('xl/styles.xml')){let s=await xml('xl/styles.xml');custom=new Map(all(s,'numFmt').map(x=>[+x.getAttribute('numFmtId'),x.getAttribute('formatCode')]));formats=Array.from(all(s,'cellXfs')[0]?.children||[]).map(x=>+x.getAttribute('numFmtId'))}let is1904=all(wb,'workbookPr')[0]?.getAttribute('date1904')==='1';let sheets=[];for(let sh of all(wb,'sheet').slice(0,100)){let path=mapping.get(sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'));if(!path)continue;path=path.startsWith('/')?path.slice(1):'xl/'+path;let d=await xml(path),grid=[];for(let c of all(d,'c')){let m=c.getAttribute('r')?.match(/^([A-Z]+)(\d+)$/);if(!m)continue;let r=+m[2]-1,k=[...m[1]].reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1;if(r>=10000||k>=256)continue;let t=c.getAttribute('t'),raw=all(c,'v')[0]?.textContent;let v;if(t==='s')v=ss[+raw]??'';else if(t==='inlineStr')v=all(c,'t').map(x=>x.textContent).join('');else if(t==='e'||raw==null)v='';else if(t==='str'||t==='d')v=raw;else{v=Number(raw);if(!Number.isFinite(v))v=raw;else{let f=formats[+c.getAttribute('s')||0],code=(custom.get(f)||'').replace(/"[^"]*"|\\./g,'');if(f===9||f===10||code.includes('%'))v=(v*100)+'%';else if([14,15,16,17,22].includes(f)||/[dy]/i.test(code)){let dt=new Date(Date.UTC(is1904?1904:1899,is1904?0:11,is1904?1:30)+Math.floor(v)*86400000);v=dt.toISOString().slice(0,10)}else if([18,19,20,21,45,46,47].includes(f)||/[hs]/i.test(code))v=v*86400;}}(grid[r]||=[])[k]=v;}sheets.push({name:sh.getAttribute('name'),grid:Array.from(grid,r=>r||[])})}return sheets;}
function readXls(buf){const a=new Uint8Array(buf),d=new DataView(buf),u=(v,o)=>v.getUint32(o,true),h=(v,o)=>v.getUint16(o,true),size=2**h(d,30),miniSize=2**h(d,32),end=0xfffffffa;if(![512,4096].includes(size)||miniSize!==64)throw Error('Onbekend XLS-formaat. Sla op als .xlsx.');const sec=i=>{let start=(i+1)*size;if(start+size>a.length)throw Error('Beschadigd XLS-bestand.');return a.subarray(start,start+size)},view=x=>new DataView(x.buffer,x.byteOffset,x.byteLength),cat=xs=>{let out=new Uint8Array(xs.reduce((n,x)=>n+x.length,0)),p=0;for(let x of xs){out.set(x,p);p+=x.length}return out};let dif=[];for(let p=76;p<512;p+=4)if(u(d,p)<end)dif.push(u(d,p));let di=u(d,68),seen=new Set();while(di<end&&!seen.has(di)){seen.add(di);let v=view(sec(di));for(let p=0;p<size-4;p+=4)if(u(v,p)<end)dif.push(u(v,p));di=u(v,size-4)}let fat=[];for(let i of dif){let v=view(sec(i));for(let p=0;p<size;p+=4)fat.push(u(v,p))}function chain(i,table,get){let out=[],s=new Set();while(i<end){if(s.has(i)||i>=table.length)throw Error('Beschadigde XLS-sector.');s.add(i);out.push(get(i));i=table[i]}return cat(out)}let dir=chain(u(d,48),fat,sec),entries=[];for(let p=0;p+128<=dir.length;p+=128){let e=view(dir.subarray(p,p+128)),n=h(e,64);if(n>=2&&n<=64)entries.push({name:new TextDecoder('utf-16le').decode(dir.subarray(p,p+n-2)),type:e.getUint8(66),start:u(e,116),len:u(e,120)})}let book=entries.find(x=>['Workbook','Book'].includes(x.name));if(!book)throw Error('Excel-werkmap ontbreekt.');let data;if(book.len>=u(d,56))data=chain(book.start,fat,sec).subarray(0,book.len);else{let root=entries.find(x=>x.type===5),mini=chain(root.start,fat,sec),mf=view(chain(u(d,60),fat,sec)),mt=[];for(let p=0;p+4<=mf.byteLength;p+=4)mt.push(u(mf,p));data=chain(book.start,mt,i=>mini.subarray(i*miniSize,(i+1)*miniSize)).subarray(0,book.len)}let records=[];for(let p=0;p+4<=data.length;){let v=view(data.subarray(p)),k=h(v,0),n=h(v,2);if(p+4+n>data.length)throw Error('Beschadigd XLS-record.');records.push({p,k,b:view(data.subarray(p+4,p+4+n))});p+=4+n;}let strings=[],bounds=[],xfs=[],custom=new Map(),is1904=false;const str=(v,p,n,wide)=>new TextDecoder(wide?'utf-16le':'windows-1252').decode(new Uint8Array(v.buffer,v.byteOffset+p,n*(wide?2:1)));for(let i=0;i<records.length;i++){let {k,b}=records[i];if(k===0x2f)throw Error('Beveiligde Excel-bestanden worden niet ondersteund.');if(k===0x85&&b.byteLength>=8&&b.getUint8(5)===0)bounds.push({offset:u(b,0),name:str(b,8,b.getUint8(6),b.getUint8(7)&1)});if(k===0xe0)xfs.push(h(b,2));if(k===0x22)is1904=!!h(b,0);if(k===0x41e&&b.byteLength>=5)custom.set(h(b,0),str(b,5,h(b,2),b.getUint8(4)&1));if(k===0xfc){let chunks=[b];for(let j=i+1;records[j]?.k===0x3c;j++)chunks.push(records[j].b);let ci=0,pos=8;const readByte=()=>{while(pos>=chunks[ci]?.byteLength){ci++;pos=0;if(!chunks[ci])throw Error('Onvolledige XLS-tekst.')}return chunks[ci].getUint8(pos++)};const readN=n=>{let v=0;for(let z=0;z<n;z++)v+=readByte()*2**(8*z);return v};let count=u(b,4);if(count>100000)throw Error('Te veel Excel-teksten.');for(let z=0;z<count;z++){let n=readN(2),f=readByte(),rich=f&8?readN(2):0,ext=f&4?readN(4):0,wide=!!(f&1),s='';for(let c=0;c<n;c++){if(pos>=chunks[ci]?.byteLength){ci++;pos=0;if(!chunks[ci])throw Error('Onvolledige XLS-tekst.');wide=!!(readByte()&1)}s+=String.fromCharCode(readN(wide?2:1))}for(let j=0;j<rich*4+ext;j++)readByte();strings.push(s)}}}let rk=x=>{let v;if(x&2)v=x>>2;else{let b=new DataView(new ArrayBuffer(8));b.setUint32(4,x&0xfffffffc,true);v=b.getFloat64(0,true)}return x&1?v/100:v};function format(v,xf){if(typeof v!=='number'||!Number.isFinite(v))return v;let f=xfs[xf],code=(custom.get(f)||'').replace(/"[^"]*"|\\./g,'');if(f===9||f===10||code.includes('%'))return (v*100)+'%';if([14,15,16,17,22].includes(f)||/[dy]/i.test(code))return new Date(Date.UTC(is1904?1904:1899,is1904?0:11,is1904?1:30)+Math.floor(v)*86400000).toISOString().slice(0,10);if([18,19,20,21,45,46,47].includes(f)||/[hs]/i.test(code))return v*86400;return v}let sheets=[];for(let sh of bounds){let grid=[],active=false;const put=(r,c,v,xf)=>{if(r<10000&&c<256)(grid[r]||=[])[c]=format(v,xf)};for(let {p,k,b} of records){if(p===sh.offset)active=true;if(!active)continue;if(k===0xa)break;if(![0x203,0x27e,0xfd,0x6,0x204,0xbd].includes(k)||b.byteLength<6)continue;let r=h(b,0),c=h(b,2),xf=h(b,4);if(k===0xbd){for(let j=0;j<(b.byteLength-6)/6;j++)put(r,c+j,rk(u(b,6+j*6)),h(b,4+j*6));continue}let v;if(k===0x203)v=b.getFloat64(6,true);else if(k===0x27e)v=rk(u(b,6));else if(k===0xfd)v=strings[u(b,6)]??'';else if(k===0x6)v=h(b,12)===65535?'':b.getFloat64(6,true);else if(k===0x204)v=str(b,9,h(b,6),b.getUint8(8)&1);put(r,c,v,xf)}sheets.push({name:sh.name,grid:Array.from(grid,r=>r||[])})}if(!sheets.length)throw Error('Geen leesbare XLS-werkbladen; sla het bestand op als .xlsx.');return sheets;}
async function importExcelPaces(file){let sheets=await readWorkbook(file);for(let {grid} of sheets){let p=paceFromGrid(grid);if(p){commitPaces(p);return}}throw Error('Geen tempotabel gevonden. Gebruik een kopregel Afstand met percentages, of % met afstanden naast elkaar.');}
async function excelScheduleLines(file){let sheets=await readWorkbook(file),out=[];for(let {grid} of sheets){let strengthHeader=false;for(let row of grid){let cells=row.map(cellText).filter(Boolean);if(!cells.length)continue;if(/^(?:datum|dag|date)$/i.test(cells[0]))continue;if(dateHeading(cells[0],importYear)){strengthHeader=false;out.push(cells[0]);if(cells.length>1)out.push(...cells.slice(1).flatMap(x=>x.split(/\r?\n/)));continue}if(/^oefening$/i.test(cells[0])&&cells.length>=2){strengthHeader=true;continue}if(strengthHeader&&cells.length>=2&&!/^week\b/i.test(cells[0])){out.push({strength:[{name:cells[0],sets:cells[1],notes:cells.slice(2).join(' · ')}]});continue}out.push(...cells.flatMap(x=>x.split(/\r?\n/)));}}return out;}

async function readScheduleFile(file){if(file.size>15*1024*1024)throw Error('Maximaal 15 MB per bestand.');let ext=file.name.split('.').pop().toLowerCase();if(['xls','xlsx'].includes(ext))return excelScheduleLines(file);if(ext==='docx')return readDocx(file);if(ext==='pdf')return readPdf(file);if(['txt','csv','tsv'].includes(ext))return (await file.text()).split(/\r?\n|\f/);throw Error('Niet ondersteund. Gebruik PDF, DOCX, Excel of tekst.')}
function collision(t){return !trainerMode&&isScheduled(t)&&scheduledTrainings().find(x=>x.id!==t.id&&x.date===t.date&&((x.type==='Kracht')===(t.type==='Kracht'))&&(!x.start||!t.start||x.start===t.start))}
function sameImportedTraining(a,b){
  return a.date===b.date && a.start===b.start && a.type===b.type && a.name===b.name &&
    (a.notes||'')===(b.notes||'') && variantSignature(a.sets)===variantSignature(b.sets) &&
    JSON.stringify(a.strength||[])===JSON.stringify(b.strength||[]);
}
function alreadyImported(t){return !trainerMode && db.trainings.some(other=>sameImportedTraining(other,t))}
async function processSchedules(files,raw=''){let token=++importToken;importBusy=true;importDraft=[];importMessages=[];if(tab==='scheduleImport')render();try{for(let file of files){try{let lines=await readScheduleFile(file),ts=parseSchedule(lines);if(!ts.length)throw Error('Geen herkenbare trainingsdatums gevonden.');if(token!==importToken)return;importDraft.push(...ts.map(t=>({...t,source:file.name})));importMessages.push(`${file.name}: ${ts.length} trainingen herkend.`)}catch(e){window.strideIncident?.('import');if(token!==importToken)return;importMessages.push(`${file.name}: ${e.message}`)}}if(raw.trim()){let ts=parseSchedule(raw.split(/\r?\n|\f/));importDraft.push(...ts.map(t=>({...t,source:'Geplakte tekst'})));importMessages.push(`Geplakte tekst: ${ts.length} trainingen herkend.`)}if(token!==importToken)return;importDraft=sortTs(importDraft.map(t=>{const training=strengthSchedule(t,trainerMode?'general':importGroup);return {...training,chosen:!collision(training)}}))}finally{if(token===importToken){importBusy=false;if(tab==='scheduleImport')render()}}}
function renderScheduleImport(v){const chosen=draftChoiceCount(), visible=importDraft.filter(isScheduled).length;v.innerHTML=`<div class="hero"><div><h1>${trainerMode?'Schema publiceren':'Schema importeren'}</h1><p>${trainerMode?'Publiceer een schema voor al je gekoppelde atleten.':'Voeg je eigen schema of een schema van je trainer toe aan je planning.'}</p></div></div><div id="stride-team-panel"></div><div class="card"><h2>Upload je trainingsschema</h2><p>Upload PDF, Word (.docx), Excel (.xls/.xlsx) of een tekstbestand.</p><div class="grid"><div><label for="importYear">Jaar als het in je schema ontbreekt</label><input id="importYear" type="number" min="2000" max="2100" value="${importYear}"></div><div><label id="variantLabel">Trainingsvariant</label><div class="variant-switch" role="group" aria-labelledby="variantLabel"><button type="button" data-variant="general" aria-pressed="${importGroup==='general'}" ${importBusy?'disabled':''}>Senioren</button><button type="button" data-variant="u20" aria-pressed="${importGroup==='u20'}" ${importBusy?'disabled':''}>U18 / U20</button></div><p class="muted variant-help">${trainerMode?'Atleten krijgen de krachtplanning van hun gekozen variant.':'Senioren: kracht op dinsdag en vrijdag. U18/U20: alleen de vrijdagtraining, op donderdag.'}</p>${trainerMode?'':`<p role="status" class="muted" id="variantStatus">${esc(variantMessage)}</p>`}</div></div><div id="dropSchedule" tabindex="0" role="button" class="uploadzone ${importBusy?'busy':''}"><strong>${importBusy?'Bestanden verwerken…':'Sleep je trainingsbestanden hierheen'}</strong><span>of selecteer een of meerdere bestanden · max. 15 MB per bestand</span><input id="scheduleFiles" type="file" multiple accept=".pdf,.docx,.xls,.xlsx,.txt,.csv,.tsv" ${importBusy?'disabled':''}></div><details><summary>Of plak de tekst uit je schema</summary><label for="scheduleText">Trainingstekst</label><textarea id="scheduleText" placeholder="Maandag 14 december\n3x200-150-150m op 70%\n3 min hp\n6 min sp"></textarea><button class="primary small" data-parse-text ${importBusy?'disabled':''}>Tekst verwerken</button></details><p class="muted">Controleer de herkende trainingen. Vul scans en afwijkende schema’s zo nodig handmatig aan.</p></div>${importMessages.length?`<div class="card"><h3>Importresultaat</h3>${importMessages.map(m=>`<p>${esc(m)}</p>`).join('')}</div>`:''}${importDraft.length?`<div class="card"><div class="row between"><div><div class="eyebrow">Controle voor toevoegen</div><h2>${visible} trainingen herkend</h2></div>${trainerMode?'':`<button class="primary" data-commit-schedule ${chosen?'':'disabled'}>Voeg ${chosen} toe</button>`}</div><p>${trainerMode?'Vink aan welke trainingen je wilt delen. Atleten voegen het schema zelf toe aan hun planning.':'Oorspronkelijke tekst blijft bewaard. Bestaande trainingen zijn standaard uitgevinkt. Aangevinkte dubbele trainingen worden overgeslagen.'}</p>${importDraft.map((t,i)=>!isScheduled(t)?'':`<article class="import-preview"><div class="row between"><label class="import-check"><input type="checkbox" data-import-choice="${i}" ${t.chosen&&!alreadyImported(t)?'checked':''} ${alreadyImported(t)?'disabled':''}><span><strong>${esc(fmtDate(t.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</strong><br>${esc(t.name)}</span></label><span class="tag">${esc(t.type)}</span></div><p class="muted">${esc(t.source)} · ${t.sets.length} looponderdelen · ${t.strength.length} krachtoefeningen</p>${alreadyImported(t)?'<p class="notice">Deze training staat al in je planning.</p>':collision(t)?`<p class="notice">Mogelijke overlap met ${esc(collision(t).name)} (${esc(collision(t).start||'tijd onbekend')}). Vink aan om beide trainingen te bewaren.</p>`:''}${t.variants?`<p class="variant-indicator">Schema ${t.variant==='u20'?'U18/U20':'Senioren'} toegepast</p>`:''}${t.warnings.map(w=>`<p class="muted">⚠ ${esc(w)}</p>`).join('')}<details><summary>Bekijk gekozen onderdelen en originele coachtekst (beide varianten)</summary>${t.sets.map(s=>`<div class="set"><div><strong>${esc(setName(s))}</strong><small>${esc(s.pace||'Op gevoel')} ${esc(s.rest)}</small></div><strong>${esc(displayTarget(s))}</strong></div>`).join('')}${strengthRows(t)}<p style="white-space:pre-wrap">${esc(t.notes)}</p></details></article>`).join('')}<div class="footer-actions"><button data-clear-schedule>Wissen</button>${trainerMode?'':`<button class="primary" data-commit-schedule ${chosen?'':'disabled'}>Voeg ${chosen} trainingen toe</button>`}</div>${trainerMode?`<form id="publishSchedule" class="stride-editor">${team?.audience()||""}<label>Naam van het schema<input name="title" minlength="2" maxlength="120" required></label><div><button class="primary" type="submit" ${chosen?'':'disabled'}>Publiceer voor je atleten</button></div><p role="status" id="publishStatus"></p></form>`:''}</div>`:''}`;let drop=$('#dropSchedule');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});drop.addEventListener('dragleave',()=>drop.classList.remove('over'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');if(!importBusy)processSchedules([...e.dataTransfer.files])});drop.addEventListener('click',e=>{if(e.target!==$('#scheduleFiles')&&!importBusy)$('#scheduleFiles').click()});drop.addEventListener('keydown',e=>{if(e.target===drop&&['Enter',' '].includes(e.key)){e.preventDefault();if(!importBusy)$('#scheduleFiles').click()}})}
function commitSchedules(){if(!draftChoiceCount())return;let n=0,skipped=0;for(let t of importDraft.filter(x=>x.chosen)){if(alreadyImported(t)){skipped++;continue}let {warnings,chosen,altUsed,...training}=t;db.trainings.push(training);if(isScheduled(t))n++}save();importDraft=[];importMessages=[`${n} trainingen toegevoegd aan je planning.${skipped?' '+skipped+' dubbele trainingen overgeslagen.':''}`];render()}


const weightKey=name=>String(name||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('nl-NL');
function weightRecords(){if(!Array.isArray(db.weights))db.weights=[];return db.weights}
function weightExercises(){let names=new Map(exerciseCatalog.map(n=>[weightKey(n),n.charAt(0).toUpperCase()+n.slice(1)]));for(let t of db.trainings)for(let x of t.strength||[]){let name=String(x.name||'').trim();if(name&&!names.has(weightKey(name)))names.set(weightKey(name),name.charAt(0).toUpperCase()+name.slice(1))}for(let w of weightRecords())if(w.exercise&&!names.has(weightKey(w.exercise)))names.set(weightKey(w.exercise),w.exercise);return [...names.values()].sort((a,b)=>a.localeCompare(b,'nl'))}
const weightModes={'kg':'Gewicht (kg)','body':'Lichaamsgewicht','assist':'Ondersteuning (kg)','band':'Elastiek / overig'};
const weightNumber=n=>Number(n).toLocaleString('nl-NL',{maximumFractionDigits:2});
function weightLoad(w){return w.mode==='kg'?weightNumber(w.kg)+' kg':w.mode==='assist'?weightNumber(w.kg)+' kg ondersteuning':weightModes[w.mode]||'—'}
function weightSorted(){return [...weightRecords()].sort((a,b)=>b.date.localeCompare(a.date)||String(b.created||'').localeCompare(String(a.created||'')))}
function tableTabs(){return `<h1>Tempo & gewichten</h1><div class="table-tabs" role="group" aria-label="Kies tabel"><button data-table-view="pace" aria-pressed="${tableView==='pace'}">Tempotabel</button><button data-table-view="weights" aria-pressed="${tableView==='weights'}">Gewichtentabel</button></div>`}
function weightRow(name){let latest=weightSorted().find(w=>weightKey(w.exercise)===weightKey(name));let old=weightEdit&&weightKey(weightEdit.exercise)===weightKey(name)?weightEdit:null;return `<tr data-weight-row="${esc(name)}"><td><strong>${esc(name)}</strong><small>${latest?esc(fmtDate(latest.date,{day:'numeric',month:'short'}))+' · '+esc(weightLoad(latest))+' · '+latest.sets+' × '+latest.reps:'Nog geen registratie'}</small></td><td><input aria-label="Sets ${esc(name)}" data-wfield="sets" type="number" min="1" max="100" step="1" placeholder="—" value="${esc(old?.sets??'')}"></td><td><input aria-label="Herhalingen ${esc(name)}" data-wfield="reps" type="number" min="1" max="10000" step="1" placeholder="—" value="${esc(old?.reps??'')}"></td><td><select aria-label="Belasting ${esc(name)}" data-wfield="mode">${Object.entries(weightModes).map(([k,v])=>`<option value="${k}" ${k===(old?.mode||'kg')?'selected':''}>${v}</option>`).join('')}</select></td><td><input aria-label="Gewicht in kg ${esc(name)}" data-wfield="kg" type="number" min="0" max="1000" step="0.01" placeholder="kg" value="${esc(old?.kg??'')}" ${old&&['body','band'].includes(old.mode)?'disabled':''}></td><td><input aria-label="Opmerking ${esc(name)}" data-wfield="note" placeholder="Per been, per arm, enz." value="${esc(old?.note??'')}"></td></tr>`}
function weightBest(records){let groups=new Map();for(let w of records){if(!w.exercise||!Number.isFinite(+w.reps)||+w.reps<1)continue;let key=JSON.stringify([weightKey(w.exercise),w.mode,['kg','assist'].includes(w.mode)?Number(w.kg):null]);let prev=groups.get(key);if(!prev||+w.reps>+prev.reps||(+w.reps===+prev.reps&&+w.sets>+prev.sets))groups.set(key,w)}return [...groups.values()]}
function estimatedMax(w){let kg=Number(w.kg),r=Number(w.reps);if(w.mode!=='kg'||!(kg>0)||!Number.isInteger(r)||r<1||r>12)return null;return r===1?kg:kg*(1+r/30)}
function maxDisplay(n){return n==null?'—':Number(n).toLocaleString('nl-NL',{minimumFractionDigits:1,maximumFractionDigits:1})+' kg'}
function bestMax(records){return records.filter(w=>estimatedMax(w)!=null).sort((a,b)=>estimatedMax(b)-estimatedMax(a))[0]||null}
function prActions(w){return w.trainingId&&getT(w.trainingId)?`<button class="small" data-log="${esc(w.trainingId)}" title="Training bewerken" aria-label="Training bewerken">✎</button>`:`<button class="small" data-weight-edit="${esc(w.id)}" title="Bewerken" aria-label="Registratie bewerken">✎</button> <button class="small danger" data-weight-delete="${esc(w.id)}" title="Verwijderen" aria-label="Registratie verwijderen">×</button>`}
function prCard(name,records){let max=bestMax(records);let sorted=[...records].sort((a,b)=>a.mode===b.mode?(a.mode==='assist'?Number(a.kg)-Number(b.kg):Number(b.kg)-Number(a.kg)):a.mode==='kg'?-1:b.mode==='kg'?1:a.mode.localeCompare(b.mode));return `<article class="pr-card" data-pr-exercise="${esc(name)}"><h3>${esc(name)}</h3><div class="pr-max"><small>Geschatte 1RM</small><b>${maxDisplay(max?estimatedMax(max):null)}</b><small>${max?esc(weightLoad(max))+' × '+esc(max.reps)+' herh.':'Nog geen geschikte gewichtsset'}</small></div><table class="pr-table"><thead><tr><th>Gewicht</th><th>Beste reps</th><th>1RM</th><th><span class="muted">Actie</span></th></tr></thead><tbody>${sorted.map(w=>`<tr data-pr-record="${esc(w.id)}"><td><strong>${esc(weightLoad(w))}</strong><small>${esc(fmtDate(w.date,{day:'numeric',month:'short'}))}${w.note?' · '+esc(w.note):''}</small></td><td><strong>${esc(w.reps)}</strong><small>${esc(w.sets)} set${+w.sets===1?'':'s'}</small></td><td>${maxDisplay(estimatedMax(w))}</td><td>${prActions(w)}</td></tr>`).join('')}</tbody></table></article>`}
function renderWeights(v){let names=weightExercises(),records=weightSorted(),best=weightBest(records),active=names.filter(n=>best.some(w=>weightKey(w.exercise)===weightKey(n))),missing=names.filter(n=>!active.includes(n)),legacy=sortTs(db.trainings.filter(t=>t.log&&t.strength?.some((x,i)=>t.log.strength?.[i]))).reverse();v.innerHTML=tableTabs()+`<section class="card"><div class="eyebrow">Persoonlijke records</div><h2>Jouw krachtprogressie</h2><details><summary>Laatste trainingen per oefening</summary>${active.map(n=>`<p><b>${esc(n)}</b>${insights.chart(records.filter(w=>weightKey(w.exercise)===weightKey(n)&&w.mode==='kg').slice(0,10).reverse().map(w=>[w.date,w.kg]),'kg')}<br>${records.filter(w=>weightKey(w.exercise)===weightKey(n)).slice(0,3).map(w=>esc(fmtDate(w.date,{day:'numeric',month:'short'}))+' · '+esc(weightLoad(w))+' × '+esc(w.reps)).join('<br>')}</p>`).join('')||'Voeg eerst een resultaat toe.'}</details><p>Per oefening en gewicht zie je het record met de meeste herhalingen.</p><div class="pr-stats"><div><span class="muted">Oefeningen met resultaat</span><strong>${active.length}/${names.length}</strong></div><div><span class="muted">Gewichtsrecords</span><strong>${best.length}</strong></div></div><details class="help-details"><summary>Hoe wordt 1RM geschat?</summary><p class="pr-note">STRIDE schat je 1RM met de Epley-formule bij 1–12 herhalingen met extern gewicht. Bij één herhaling telt het getilde gewicht. Bij een set met herhalingen over kan de schatting lager uitvallen.</p></details><div role="status" class="pr-status">${esc(weightMessage)}</div></section>${active.length?`<div class="pr-grid">${active.map(n=>prCard(n,best.filter(w=>weightKey(w.exercise)===weightKey(n)))).join('')}</div>`:'<p class="muted">Je eerste record verschijnt zodra je een gewicht registreert.</p>'}`+`<details class="card weight-entry-collapse" ${weightEdit||weightMessage||!active.length?'open':''}><summary>Gewichten handmatig registreren</summary><div class="weight-entry-title"><h2>Gewichten registreren</h2><span class="tag">${names.length} oefeningen</span></div><p>Registreer elk gewicht apart. Noteer zo nodig of het gewicht per arm of been geldt.</p><form id="weightsForm"><label for="weightDate">Trainingsdatum</label><input id="weightDate" class="weight-date" type="date" required value="${esc(weightDate)}"><p class="scroll-hint">Veeg of scrol naar rechts voor alle invoervelden. De oefening blijft zichtbaar.</p>${weightEdit?'<div class="notice">Je past één bestaande registratie aan. <button type="button" class="small" data-weight-cancel>Annuleren</button></div>':''}<div class="scroll" tabindex="0" role="region" aria-label="Gewichtentabel, horizontaal scrollbaar"><table class="weight-table"><thead><tr><th>Oefening / laatste resultaat</th><th>Sets</th><th>Herhalingen per set</th><th>Belasting</th><th>Gewicht (kg)</th><th>Opmerking</th></tr></thead><tbody>${(weightEdit?names.filter(n=>weightKey(n)===weightKey(weightEdit.exercise)):names).map(weightRow).join('')}</tbody></table></div><div class="footer-actions"><button class="primary" type="submit">${weightEdit?'Wijziging opslaan':'Ingevulde resultaten opslaan'}</button></div><div role="status" class="weight-status">${esc(weightMessage)}</div></form></details>`+`${missing.length?`<details class="card"><summary>Nog geen resultaten · ${missing.length} oefeningen</summary><div class="pr-missing">${missing.map(n=>`<span>${esc(n)}</span>`).join('')}</div></details>`:''}${legacy.length?`<details class="card"><summary>Oude vrije tekst uit het logboek</summary><p>Deze tekst blijft bewaard, maar is niet automatisch als gewicht of herhalingen geïnterpreteerd.</p>${legacy.map(t=>`<div class="setedit"><strong>${esc(fmtDate(t.date))} · ${esc(t.name)}</strong>${t.strength.map((x,i)=>t.log.strength?.[i]?`<div class="set"><span>${esc(x.name)}</span><strong>${esc(t.log.strength[i])}</strong></div>`:'').join('')}</div>`).join('')}</details>`:''}`}

function saveWeightForm(){let date=$('#weightDate').value,entries=[];for(let row of document.querySelectorAll('[data-weight-row]')){let val=k=>row.querySelector('[data-wfield="'+k+'"]').value.trim(),sets=val('sets'),reps=val('reps'),kg=val('kg'),mode=val('mode'),note=val('note'),name=row.dataset.weightRow;if(!sets&&!reps&&!kg&&!note&&mode==='kg')continue;if(!sets||!reps||!Number.isInteger(+sets)||!Number.isInteger(+reps)||+sets<1||+reps<1||(['kg','assist'].includes(mode)&&(kg===''||!Number.isFinite(+kg)||+kg<0))){alert('Vul geldige sets, herhalingen en zo nodig het gewicht in voor '+name+'.');return}entries.push({id:weightEdit?.id||uid(),exercise:name,date,sets:+sets,reps:+reps,mode,kg:['kg','assist'].includes(mode)?+kg:null,note,created:weightEdit?.created||new Date().toISOString()})}if(!entries.length){alert('Vul minstens één oefening in.');return}if(weightEdit){db.weights=weightRecords().filter(w=>w.id!==weightEdit.id);weightEdit=null}weightRecords().push(...entries);weightDate=date;weightMessage=entries.length===1?'1 resultaat opgeslagen.':entries.length+' resultaten opgeslagen.';save();render()}

function pendingReminderCard(){let pending=sortTs(scheduledTrainings().filter(t=>!t.log&&schedule(t)<=Date.now()));return pending.length?`<details class="card"><summary>Openstaande evaluaties (${pending.length})</summary>${pending.map(t=>`<div class="row between" style="margin:8px 0"><span>${esc(fmtDate(t.date))} · ${esc(t.name)}</span><button class="small" data-log="${esc(t.id)}">Evalueren</button></div>`).join('')}</details>`:''}
const paths={
today:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
plan:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M7 14h2m4 0h3m-9 3h2',
scheduleImport:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',
log:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M4 18h16M9 8h6m-6 4h4',
pace:'M2 12h5l3-9 4 18 3-9h5',
race:'M5 22V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
core:'M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12',
team:'M15 21v-2a6 5 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m0 4q5 1 4 6',
settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0'};
function navigation(){
 for(const button of document.querySelectorAll('#nav [data-tab]')){
 const key=button.dataset.tab;
 const label=button.textContent;
 button.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg><span></span>';
 button.lastElementChild.textContent=label;
 }
}
const dock=document.createElement('nav');
dock.className='quicknav';dock.setAttribute('aria-label','Snel naar');
dock.innerHTML=['today','plan','log','pace','core'].map((k,i)=>'<button data-tab="'+k+'"><svg width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'+['Vandaag','Planning','Logboek','Tabellen','Core'][i]+'</button>').join('');
document.body.appendChild(dock);
const menu=document.querySelector('#menu');
function toggleMenu(show){document.body.classList.toggle('open',show);menu.setAttribute('aria-expanded',String(show))}
menu.onclick=()=>toggleMenu(!document.body.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))toggleMenu(false);if(e.target.closest('[data-tab]'))window.scrollTo(0,0)});
function dashboard(){
  const monday=shift(selected,-((dayObj(selected).getDay()+6)%7)),sunday=shift(monday,6);
  const all=sortTs(scheduledTrainings()), week=all.filter(t=>t.date>=monday&&t.date<=sunday);
  const ts=week.filter(t=>t.date===selected),done=week.filter(t=>t.log&&t.log.outcome!=='Overgeslagen').length;
  const minutes=week.reduce((s,t)=>s+(Number(t.duration)||0),0);
  const next=all.find(t=>t.date>selected);
  const date=d=>esc(fmtDate(d,{day:'numeric',month:'short'}));
  const weekday=esc(fmtDate(selected,{weekday:'long'}));
  const counts=Array.from({length:7},(_,i)=>week.filter(t=>t.date===shift(monday,i)).length);
  const pct=week.length?100*done/week.length:0;
  const duration=minutes>=60?Math.floor(minutes/60)+' u'+(minutes%60?' '+minutes%60+' min':''):minutes+' min';
  const iso=dayObj(shift(monday,3)), first=new Date(iso.getFullYear(),0,1);
  const number=Math.ceil((Math.round((iso-first)/86400000)+1)/7);
  const quickTypes=[['Baantraining','M8 4h8a8 8 0 0 1 0 16H8A8 8 0 0 1 8 4z M8 8h8a4 4 0 0 1 0 8H8a4 4 0 0 1 0-8z M12 4v4'],['Kracht',paths.core],['Duurloop','M3 19 10 5l4 9 2-4 5 9H3z']];
  return `<div class="daily"><section class="track">
  <div class="kicker">${selected===today()?'Vandaag':selected<today()?'Terugblik':'Planning'}</div>
  <h1>${weekday}</h1>
  <div class="stamp">${esc(fmtDate(selected,{day:'numeric',month:'long',year:'numeric'}))}${ts.length?' · '+ts.length+' training'+(ts.length>1?'en':''):''}</div>
  ${selected===today()&&all.find(t=>!t.log&&t.date>=selected)?`<button class="next23" data-day="${all.find(t=>!t.log&&t.date>=selected).date}">Eerstvolgende · ${esc(all.filter(t=>!t.log&&t.date>=selected).slice(0,1).map(t=>[t.name,date(t.date),t.start].join(' · ')).join(''))}</button>`:''}<button class="primary" data-add-day>＋ Training plannen</button>
  </section>
  <aside class="weekmark">
  <div class="row between"><h2>Week ${number}</h2><button data-tab="plan">Planning</button></div>
  <div class="oval" aria-label="${done} van ${week.length} trainingen afgerond" role="img"><svg viewBox="0 0 240 124" aria-hidden="true">
  <g fill="none" stroke="#424448" stroke-width="1">${[3,8,13,18].map(x=>`<rect x="${x}" y="${x}" width="${240-x*2}" height="${124-x*2}" rx="${62-x}"/>`).join('')}</g>
  <path d="M120 10.5H178a51.5 51.5 0 0 1 0 103H62a51.5 51.5 0 0 1 0-103Z" pathLength="100" stroke-dasharray="${pct} 100" fill="none" stroke="#ff6828" stroke-width="14"/>
  <path d="M120 1v19m-6-4v-5m-6 0V6m-6-1V2" stroke="#ff8956" stroke-width="2"/></svg>
  <div><b>${done}<small> / ${week.length}</small></b>afgerond</div></div>
  <div class="volume">${minutes?duration+' gepland':week.length?'Duur nog onbekend':'Week vrij'}</div>
  </aside></div>
  <section class="panel calendar"><div class="row between"><h2>${date(monday)} – ${date(sunday)}</h2><div class="weekctrl"><button data-week="-7" aria-label="Vorige week">‹</button><button data-today>Vandaag</button><button data-week="7" aria-label="Volgende week">›</button></div></div>
  <div class="week">${counts.map((count,i)=>{const d=shift(monday,i);return `<button class="day ${d===selected?'active':''}" data-day="${d}" aria-label="${esc(fmtDate(d))}, ${count} trainingen" aria-pressed="${d===selected}"><span>${fmtDate(d,{weekday:'short'})}</span><b>${dayObj(d).getDate()}</b><i class="dot ${count?'':'nodot'}"></i></button>`}).join('')}</div>${insights.month(selected,all)}</section>
  <section class="sessions"><div class="row between dayhead"><h2>${ts.length?'Trainingen':'Geen training gepland'}</h2>${ts.length?trainingViewToggle():'<button data-tab="scheduleImport">Schema importeren</button>'}</div>${pendingReminderCard()}
  ${ts.length?ts.map(trainingCard).join(''):`<div class="choose">${quickTypes.map(([name,path])=>`<button data-preset="${name}" aria-label="${name} plannen"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${name}<span aria-hidden="true">+</span></button>`).join('')}</div>`}
  ${next?`<button class="nextup" data-day="${esc(next.date)}"><span>Hierna</span><strong>${esc(next.name)}</strong><time>${date(next.date)}${next.start?' · '+esc(next.start):''}</time></button>`:''}</section>${insights.stats(all)}`;
}
function updateMode() {

  $('#nav').className=trainerMode?'trainer-nav':'athlete-nav';
  $('#strideMode').textContent=trainerMode?'Traineromgeving':'Atletenomgeving';
  $('#newTop').hidden=trainerMode;
  const modeLink=$('#strideModeLink');
  modeLink.hidden=!trainerMode&&!team?.isCoach();
  modeLink.href=trainerMode?'./':'./?trainer=1';
  modeLink.textContent=trainerMode?'Naar atletenapp':'Naar trainersapp';
  $('#installBanner strong').textContent=trainerMode?'Stride 2.0 Trainer op je beginscherm':'Stride 2.0 installeren';
  document.querySelector('link[rel="manifest"]').setAttribute('href',trainerMode?'./manifest-trainer.json':'./manifest.json');
  document.querySelector('meta[name="apple-mobile-web-app-title"]').content=trainerMode?'Stride 2.0 Trainer':'Stride 2.0';
  document.title=trainerMode?'Stride 2.0 Trainer':'Stride 2.0 — Trainingsplanner';
  for(const button of document.querySelectorAll('#nav button')) {
    button.hidden=trainerMode&&(button.dataset.tab!=='team'&&(!team?.isCoach()||!['scheduleImport','race'].includes(button.dataset.tab)));
    if(button.dataset.tab==='team')button.textContent=trainerMode?'Mijn atleten':'Mijn trainer';
    if(button.dataset.tab==='scheduleImport')button.textContent=trainerMode?'Schema publiceren':'Schema importeren';
  }
  navigation();
}
function teamRoleChanged() {
  updateMode();
  if(trainerMode&&!team?.isCoach()&&tab!=='team'){
    tab='team';
    render();
  }
}
function planningDays(trainings){
  const days=new Map();
  for(const training of trainings){
    if(!days.has(training.date))days.set(training.date,[]);
    days.get(training.date).push(training);
  }
  return [...days].map(([date,entries])=>
    `<section class="planning-day"><h3><span>${esc(fmtDate(date,{weekday:"short"}))}</span><b>${dayObj(date).getDate()}</b>${esc(fmtDate(date,{month:"short",year:"numeric"}))}</h3><div>${entries.map(trainingCard).join("")}</div></section>`
  ).join('');
}

let planningPeriod='upcoming';
function render(){
 const v=$('#view');
 v.dataset.screen=tab;
 document.body.dataset.mode=trainerMode?'coach':'runner';
 drawScreen();
 document.querySelectorAll('.quicknav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false'));
 const group=(cls,nodes)=>{
  const box=document.createElement('div');box.className=cls;
  if(nodes[0]){nodes[0].before(box);box.append(...nodes)}
  return box
 };
 const fold=(el,open=false)=>{
  const title=el?.querySelector('h2,h3');if(!title)return;
  const d=document.createElement('details');d.className='card fold';d.open=open;
  const label=document.createElement('summary');label.textContent=title.textContent;
  title.remove();el.before(d);d.append(label,...el.childNodes);el.remove()
 };
 if(tab==='plan'&&!v.querySelector('.planning-day'))v.querySelector('.training-view-toggle')?.remove();
 const cards=[...v.querySelectorAll(':scope > .card')];
 if(tab==='settings'&&cards.length){
  const box=group('preferences',cards);fold(box.querySelector('#backup')?.closest('.card'));fold(box.querySelector('#notificationStatus')?.closest('.card'),true)
 }
 if(tab==='pace'&&v.querySelector('#paste'))fold(v.querySelector('#paste').closest('.card'),false);
 if(tab==='scheduleImport')v.querySelector('#dropSchedule')?.closest('.card')?.classList.add('uploader');
 if((tab==='plan'||tab==='log')&&v.querySelector('h1')){
  const journal=tab==='log', rows=journal?db.trainings.filter(t=>t.log):scheduledTrainings().filter(t=>planningPeriod==='past'?t.date<today():t.date>=today());
  const stats=journal?[[rows.filter(t=>t.log.outcome!=='Overgeslagen').length,'Afgerond'],[rows.filter(t=>hasLoggedTimes(t)).length,'Met tijden'],[rows.filter(t=>t.strength?.length).length,'Met kracht']]:[[rows.length,'Trainingen'],[new Set(rows.map(t=>t.date)).size,'Trainingsdagen'],[rows.reduce((a,t)=>a+(Number(t.duration)||0),0),'Minuten']];
  if(rows.length)v.querySelector('h1').insertAdjacentHTML('afterend','<div class="metrics">'+stats.map(([n,l])=>'<div><b>'+n+'</b>'+l+'</div>').join('')+'</div>');
  if(journal&&rows.length){
   const entries=cards.filter(x=>x.hasAttribute('data-logentry'));const box=group('journal',entries);
   box.insertAdjacentHTML('beforebegin','<input type="search" id="findlog" placeholder="Zoek op training, afstand of datum" aria-label="Zoek in logboek"><p id="matches" role="status"></p>');
   $('#findlog').insertAdjacentHTML('beforebegin',`<div class="row"><label>Status<select id="byStatus"><option value="">Alle statussen</option><option>Afgerond</option><option>Aangepast</option><option>Overgeslagen</option></select></label><label>Soort<select id="byKind"><option value="">Alle trainingen</option>${[...new Set(rows.map(t=>t.type))].map(x=>`<option>${esc(x)}</option>`).join('')}</select></label></div>`)
   $('#byStatus').onchange=$('#byKind').onchange=$('#findlog').oninput=()=>{let count=0;entries.forEach(el=>{el.hidden=!!(($('#byStatus').value&&el.dataset.outcome!==$('#byStatus').value)||($('#byKind').value&&el.dataset.kind!==$('#byKind').value)||!el.textContent.toLowerCase().includes($('#findlog').value.trim().toLowerCase()));if(!el.hidden)count++});$('#matches').textContent=count+' gevonden'}
  }
  v.querySelector('.empty')?.insertAdjacentHTML('beforeend',journal?'<br><button data-tab="today">Naar vandaag</button>':'<br><button data-tab="scheduleImport">Schema importeren</button>');
 }
}
function drawScreen(){
  document.querySelectorAll('#nav button').forEach(b=>{
    b.classList.toggle('active',b.dataset.tab===tab);
    if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  const v=$('#view');
  if(tab==='team'||tab==='race'||(trainerMode&&!team?.isCoach())){
    v.innerHTML='<section id="stride-team-panel"></section>';
    team?.draw(true);
    return;
  }
  if(tab==='core'){core?.render(v);return}
  if(tab==='today'){v.innerHTML=dashboard()}
else if(tab==='plan'){
  const date=today(), past=planningPeriod==='past';
  const visible=sortTs(scheduledTrainings()).filter(t=>past?t.date<date:t.date>=date);
  if(past) visible.reverse();
  v.innerHTML=`<h1>Planning</h1><div class="planning-tabs" role="tablist" aria-label="Trainingsperiode">
    <button type="button" data-period="upcoming" role="tab" id="planning-upcoming" aria-controls="planning-panel" tabindex="${!past?0:-1}" aria-selected="${!past}">Aankomend</button>
    <button type="button" data-period="past" role="tab" id="planning-past" aria-controls="planning-panel" tabindex="${past?0:-1}" aria-selected="${past}">Verleden</button>
    </div><section id="planning-panel" role="tabpanel" tabindex="0" aria-labelledby="planning-${planningPeriod}">${trainingViewToggle()}<h2>${past?'Eerdere trainingen':'Komende trainingen'}</h2>
    ${visible.length?planningDays(visible):'<div class="card empty">'+(past?'Je hebt nog geen eerdere trainingen.':'Je planning is nog leeg.')+'</div>'}</section>`;
  v.querySelector('[role="tablist"]').onkeydown=e=>{
    const keys=['ArrowLeft','ArrowRight','Home','End'];
    if(!keys.includes(e.key)) return;
    e.preventDefault();
    const next=e.key==='Home'?'upcoming':e.key==='End'?'past':past?'upcoming':'past';
    v.querySelector('[data-period="'+next+'"]').click();
  };
  v.querySelectorAll('[data-period]').forEach(button=>button.onclick=()=>{
    planningPeriod=button.dataset.period;
    render();
    v.querySelector('[data-period="'+planningPeriod+'"]').focus({preventScroll:true});
  });
}
else if(tab==='scheduleImport'){renderScheduleImport(v);team?.draw(true)}
else if(tab==='pace'&&tableView==='weights'){renderWeights(v)}
else if(tab==='pace'){let p=db.paces,displayCols=[...p.cols].sort((a,b)=>(b==='100%')-(a==='100%'));v.innerHTML=tableTabs()+`<p><strong>Schrijf je PR’s op in seconden.</strong></p><details class="help-details"><summary>Hoe worden tempo’s berekend?</summary>Vul de oranje 100%-kolom in. STRIDE berekent de andere tempo’s. ≈ betekent dat een tijd geschat is op basis van omliggende afstanden of de dichtstbijzijnde snelheid.</details>${!p.rows.length ? '<p>Begin met een lege tabel voor 10 afstanden van 60 t/m 600 meter. Vul je eigen 100%-tijden in.</p><button class="primary" type="button" data-blank-paces>Start met een blanco tabel</button>' : ''}<div class="card"><h3>Eigen tabel uploaden of plakken</h3><p>Upload Excel, CSV of TSV, of plak cellen. Zet afstanden bovenaan of links. Gebruik seconden of minuten en seconden. Stride zet 1:04 om naar 64 seconden.</p><textarea id="paste" aria-label="Plak je tempotabel" placeholder="Afstand&#9;Tempo A&#9;Tempo B&#10;200&#9;30&#9;28&#10;400&#9;64&#9;60"></textarea><div class="row" style="margin-top:9px"><button class="primary" data-import>Importeren</button><label class="muted" style="margin:0">Kies Excel/CSV/TSV <input type="file" id="csv" accept=".xls,.xlsx,.csv,.tsv,.txt" style="padding:5px"></label></div><p class="muted">Importeren vervangt je huidige tempotabel.</p></div><div class="card"><div class="row between"><h3>Mijn tabel</h3><div class="row"><button class="small" data-col>＋ Tempo</button><button class="small" data-distance>＋ Afstand</button></div></div><p id="pace-unit">Schrijf je PR’s op in seconden.</p><p class="scroll-hint">Veeg naar rechts voor meer tempo’s. De afstand blijft in beeld.</p><div class="scroll pace23" tabindex="0" role="region" aria-label="Tempotabel, horizontaal scrollbaar"><table><thead><tr><th>Afstand (m)</th>${displayCols.map(c=>`<th class="${c==='100%'?'pace-base':''}">${esc(c)} <button class="small" data-remove-col="${esc(c)}" title="Verwijder tempo">×</button></th>`).join('')}<th></th></tr></thead><tbody>${p.rows.map((r,i)=>`<tr><td><input aria-label="Afstand" type="number" min="1" data-distance-index="${i}" value="${esc(r.distance)}"></td>${displayCols.map(c=>`<td data-unit="${esc(c)}" class="${c==='100%'?'pace-base':''}"><input aria-label="${esc(c)} in seconden" aria-describedby="pace-unit" data-pace-row="${i}" data-pace-col="${esc(c)}" value="${esc(paceSeconds(r.values[c]))}" placeholder="sec" ${c!=='100%'&&percentNumber(c)!==null&&Number.isFinite(parseTime(r.values['100%']))?'readonly title="Automatisch berekend via 100%"':''}></td>`).join('')}<td><button class="danger small" data-remove-row="${i}">×</button></td></tr>`).join('')}</tbody></table></div>${!p.rows.length?'<p>Er is nog geen tempotabel toegevoegd.</p>':''}</div>`}
else if(tab==='log'){let ts=sortTs(db.trainings.filter(t=>t.log)).reverse();v.innerHTML=`<h1>Logboek</h1>${insights.stats(scheduledTrainings())}${insights.performances(ts)}${ts.length?ts.map(t=>`<article class="card" data-logentry="${esc(t.id)}" data-outcome="${esc(t.log.outcome||'Afgerond')}" data-kind="${esc(t.type)}"><div class="row between"><span class="tag">${esc(t.log.outcome||'Afgerond')}${t.log.feeling==='Overgeslagen'?'':' · '+esc(t.log.feeling)}</span><span class="muted">${esc(fmtDate(t.date))}</span></div><h2 style="margin-top:10px">${esc(t.name)}</h2>${t.sets.map((s,i)=>`<div class="set"><div><strong>${esc(setName(s))}</strong><small>Doel: ${esc(displayTarget(s,t.log,i))}</small>${insights.split(t,i)}</div><strong class="right">${(t.log.times[i]||[]).map(x=>esc(showTime(x))).join(' · ')||'—'}</strong></div>`).join('')}${(t.strength||[]).map((s,i)=>`<div class="set"><strong>${esc(s.name)}</strong><div class="right">${weightRecords().filter(w=>w.trainingId===t.id&&Number(w.exerciseIndex)===i).map(w=>`<div>${esc(w.sets)} × ${esc(w.reps)} · ${esc(weightLoad(w))}</div>`).join('')||'—'}${t.log.strength?.[i]?`<small>${esc(t.log.strength[i])}</small>`:''}</div></div>`).join('')}${t.log.comment?`<p>${esc(t.log.comment)}</p>`:''}<div class="row"><button class="small" data-log="${esc(t.id)}">Aanpassen</button>${(t.sets.length||hasLoggedTimes(t))?`<button type="button" class="small" data-clear-log-times="${esc(t.id)}" ${hasLoggedTimes(t)?'':'disabled'}>Tijden wissen</button>`:''}</div></article>`).join(''):'<div class="card empty"><strong>Nog geen resultaten</strong>Na je eerste training vind je hier je tijden en opmerkingen.</div>'}`}
else{v.innerHTML=`<h1>Instellingen</h1><details class="card"><summary>Privacy en mijn gegevens</summary>
<p>Deze planning bevat ${db.trainings.length} trainingen, ${db.trainings.filter(t=>t.log).length} evaluaties, ${weightRecords().length} krachtregistraties en ${(db.races||[]).length} wedstrijden.</p>
<p><b>Op dit apparaat</b> blijven je lokale kopie, evaluatieconcepten, corevoorkeuren en corelogboek bewaard. Gebruik op een gedeeld apparaat een eigen browserprofiel.</p>
<p><b>Met een account</b> synchroniseert STRIDE je planning, tijden, gewichten, wedstrijden, schema-keuze en evaluaties. Via Mijn account kun je tot tien eerdere versies bekijken en herstellen.</p>
<p><b>Je gekoppelde trainer</b> kan je naam, planning, wedstrijden en evaluaties met tijden, gewichten en opmerkingen zien. Je trainer kan reageren en ziet de ontvangst van schema’s. Je kunt de koppeling verbreken via Mijn trainer.</p>
<p><b>Beheer</b> ziet accounts, e-mailadressen, trainerskoppelingen, app-openingen en functiegebruik. Fouttellers bevatten alleen categorie, dag en aantal. Ze tellen maximaal één melding per categorie per geopende pagina, over de afgelopen 30 dagen.</p></details><p>STRIDE 2.3.1 · <button data-version23>Controleer op updates</button></p><details class="card"><summary>Wat is nieuw in 2.3.1?</summary><p>Trainingsstatussen, filters en grafieken, trainerreacties, gerichte schema’s en een instelbare coretimer. Evaluatieconcepten en het corelogboek blijven op dit apparaat. Je vindt herstelpunten onder Mijn account.</p></details>${team?.isCoach()?'':'<div class="card"><a class="stride-link" href="./?trainer=1">Naar STRIDE voor trainers</a></div>'}<div class="card"><h2>Installeren en delen</h2><div class="row"><button class="primary" data-share>Deel app</button><button data-install-app>Installeer app</button></div><p role="status" id="shareStatus" class="muted"></p></div><div class="card"><h2>Trainingsmeldingen</h2><p>Vul starttijd en duur in om een evaluatieherinnering te plannen.</p><div class="notice ${server?'success':''}">${server?'Pushserver gevonden. Activeer meldingen om ook bij een gesloten app berichten te krijgen.':'Herinneringen werken zolang STRIDE open is en je meldingen toestaat.'}</div><button class="primary" data-enable>Activeer meldingen</button><p class="muted" id="notificationStatus">${'Notification' in window?({granted:'Meldingen toegestaan',denied:'Meldingen geblokkeerd',default:'Nog geen toestemming voor meldingen'})[Notification.permission]:'Deze browser ondersteunt geen meldingen.'}</p></div><div class="card"><h2>Back-up</h2><p>Exporteer een kopie van je gegevens of importeer een opgeslagen back-up.</p><div class="row"><button data-backup>Exporteer gegevens</button><button type="button" data-recover>Herstel vorige lokale versie</button><label style="margin:0">Importeer back-up <input type="file" id="backup" accept=".json" style="padding:5px"></label></div></div>`}}
function openTraining(id,date){editId=id||null;let t=id?saturdaySession(getT(id),db.importGroup):{date:date||selected,start:'18:00',duration:90,delay:5,type:'Baantraining',name:'',notes:'',sets:[]};editSets=t.sets.map(s=>({...s}));editStrength=(t.strength||[]).map(x=>({...x}));let d=$('#trainingDialog');d.innerHTML=`<form id="trainingForm"><div class="row between"><h2>${id?'Training bewerken':'Nieuwe training'}</h2><button type="button" data-close="trainingDialog">×</button></div><label for="tname">Naam training</label><input id="tname" required value="${esc(t.name)}" placeholder="Bijv. Lange sprint"><div class="grid"><div><label for="tdate">Datum</label><input id="tdate" type="date" required value="${esc(t.date)}"></div><div><label for="tstart">Starttijd</label><input id="tstart" type="time" value="${esc(t.start)}"></div><div><label for="tduration">Duur (min)</label><input id="tduration" type="number" min="1" max="1440" required value="${t.duration}"></div><div><label for="tdelay">Melding na (min)</label><input id="tdelay" type="number" min="0" max="1440" required value="${t.delay??5}"></div></div><label for="ttype">Trainingsvorm</label><select id="ttype">${['Baantraining','Korte sprint','Lange sprint','Kracht','Fiets','Duurloop','Wedstrijd','Overig'].map(x=>`<option ${x===t.type?'selected':''}>${x}</option>`).join('')}</select><details class="instructions" ${t.notes?"open":""}><summary>Inlopen, cooling-down en instructies</summary><textarea aria-label="Instructies" id="tnotes">${esc(t.notes)}</textarea></details><div class="row between" style="margin-top:14px"><strong>Trainingsonderdelen</strong><button type="button" class="small" data-add-set>＋ Onderdeel</button></div><div id="sets"></div><div class="row between" style="margin-top:14px"><strong>Krachtoefeningen</strong><button type="button" class="small" data-add-strength>＋ Oefening</button></div><div id="strengthEdit"></div><div class="footer-actions">${id?'<button type="button" class="danger" data-delete>Verwijderen</button>':''}<button type="button" data-close="trainingDialog">Annuleren</button><button class="primary" type="submit">Opslaan</button></div></form>`;renderSets();renderStrengthEdit();d.showModal()}
function renderStrengthEdit(){let el=$('#strengthEdit');if(!el)return;el.innerHTML=editStrength.map((x,i)=>`<div class="setedit"><div class="row between"><strong>Oefening ${i+1}</strong><button type="button" class="danger small" data-remove-strength="${i}">×</button></div><label>Oefening</label><input required data-strength-index="${i}" data-strength-field="name" list="exerciseOptions" value="${esc(x.name)}"><label>Sets × herhalingen</label><input required data-strength-index="${i}" data-strength-field="sets" placeholder="3 × 8" value="${esc(x.sets)}"><label>Uitvoering / RIR</label><textarea data-strength-index="${i}" data-strength-field="notes">${esc(x.notes)}</textarea></div>`).join('')+`<datalist id="exerciseOptions">${weightExercises().map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>`}
function renderSets(){let el=$('#sets');if(!el)return;el.innerHTML=editSets.map((s,i)=>`<div class="setedit"><div class="row between"><strong>Onderdeel ${i+1}${s.label?' · '+esc(s.label):''}</strong><button type="button" class="danger small" data-remove-set="${i}">×</button></div><div class="grid"><div><label>Herhalingen</label><input type="number" min="1" max="100" required data-si="${i}" data-field="reps" value="${esc(s.reps)}"></div><div><label>${s.kind==='minutes'?'Duur (min)':'Afstand (m)'}</label><input type="number" ${s.kind==='minutes'?'min="0.01" step="any"':'min="1"'} required data-si="${i}" data-field="distance" value="${esc(s.distance)}"></div><div><label>Tempo uit tabel</label><select data-si="${i}" data-field="pace"><option value="">Eigen tempo</option>${[...new Set([...db.paces.cols,...(s.pace?[s.pace]:[])])].map(c=>`<option value="${esc(c)}" ${c===s.pace?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div><label>Rust</label><input data-si="${i}" data-field="rest" value="${esc(s.rest)}" placeholder="2 min"></div></div><label>Handmatige streeftijd (optioneel, overschrijft tabel)</label><input data-si="${i}" data-field="manual" value="${esc(s.manual)}" placeholder="Bijv. 28,5 of 1:02"><div class="muted" id="preview-${i}" style="margin-top:8px">Streeftijd: ${esc(displayTarget(s))}</div></div>`).join('')}
function logWeightRow(w={}){return `<div class="strength-entry" data-log-weight-row><div class="grid"><div><label>Sets</label><input data-lw="sets" type="number" min="1" max="100" step="1" placeholder="3" value="${esc(w.sets??'')}"></div><div><label>Herhalingen per set</label><input data-lw="reps" type="number" min="1" max="10000" step="1" placeholder="8" value="${esc(w.reps??'')}"></div><div><label>Belasting</label><select data-lw="mode">${Object.entries(weightModes).map(([k,v])=>`<option value="${k}" ${k===(w.mode||'kg')?'selected':''}>${v}</option>`).join('')}</select></div><div><label>Gewicht (kg)</label><input data-lw="kg" type="number" min="0" max="1000" step="0.01" placeholder="40" value="${esc(w.kg??'')}" ${['body','band'].includes(w.mode)?'disabled':''}></div></div><label>Opmerking (optioneel)</label><input data-lw="note" value="${esc(w.note??'')}" placeholder="Bijv. per arm"><button type="button" class="small" data-remove-log-weight>Regel verwijderen</button></div>`}
function logWeightEntries(t,i){let saved=weightRecords().filter(w=>w.trainingId===t.id&&Number(w.exerciseIndex)===i);return `<div data-log-weight-group="${i}">${(saved.length?saved:[{}]).map(logWeightRow).join('')}<button type="button" class="small" data-add-log-weight>＋ Ander gewicht / set</button></div>`}
function collectLogWeights(t){let result=[];for(let group of document.querySelectorAll('[data-log-weight-group]')){let i=Number(group.dataset.logWeightGroup),exercise=t.strength[i]?.name;if(!exercise)continue;for(let row of group.querySelectorAll('[data-log-weight-row]')){let val=k=>row.querySelector('[data-lw="'+k+'"]').value.trim(),sets=val('sets'),reps=val('reps'),kg=val('kg'),mode=val('mode'),note=val('note');if(!sets&&!reps&&!kg&&!note&&mode==='kg')continue;if(!sets||!reps||!Number.isInteger(+sets)||!Number.isInteger(+reps)||+sets<1||+reps<1||(['kg','assist'].includes(mode)&&(kg===''||!Number.isFinite(+kg)||+kg<0))){alert('Vul geldige sets, herhalingen en zo nodig gewicht in voor '+exercise+'.');return null}result.push({id:uid(),exercise,date:t.date,sets:+sets,reps:+reps,mode,kg:['kg','assist'].includes(mode)?+kg:null,note,created:new Date().toISOString(),trainingId:t.id,exerciseIndex:i})}}return result}
function hasLoggedTimes(t){
  return t?.log?.times.some(row=>row.some(time=>String(time).trim()!==''));
}
function clearLogTimes(id){
  const training=getT(id);
  if(!hasLoggedTimes(training)||!confirm('Alle geregistreerde tijden van deze training wissen?'))return;
  training.log.times=[];
  save();
  render();
  const dialog=$('#logDialog');
  if(dialog.open&&logId===id){
    dialog.querySelectorAll('[data-log-set]').forEach(input=>{input.value='';});
    dialog.querySelector('[data-clear-log-times]').disabled=true;
    dialog.querySelector('[data-log-times-status]').textContent='Opgeslagen tijden gewist.';
    dialog.querySelector('[data-log-times-status]').focus();
  }else{
    document.querySelector(`[data-log="${CSS.escape(id)}"]`)?.focus();
  }
}
function openLog(id){let t=saturdaySession(getT(id),db.importGroup);if(!t)return;logId=id;let d=$('#logDialog');d.innerHTML=`<form id="logForm"><div class="row between"><h2>Hoe ging je training?</h2><button type="button" data-close="logDialog">×</button></div><p class="muted">${esc(t.name)} · ${esc(fmtDate(t.date))}</p><label>Trainingsstatus<select id="outcome23">${['Afgerond','Aangepast','Overgeslagen'].map(x=>`<option ${t.log?.outcome===x?'selected':''}>${x}</option>`).join('')}</select></label><fieldset class="mood"><legend>Hoe voelde je je?</legend>${['Uitstekend','Goed','Redelijk','Zwaar','Slecht'].map(x=>`<label><input type="radio" name="experience" required value="${x}" ${t.log?.feeling===x?'checked':''}><span>${x}</span></label>`).join('')}</fieldset>${(t.log&&t.sets.length)||hasLoggedTimes(t)?`<div class="row"><button type="button" class="small" data-clear-log-times="${esc(t.id)}" ${hasLoggedTimes(t)?'':'disabled'}>Tijden wissen</button><span class="muted" role="status" tabindex="-1" data-log-times-status>${hasLoggedTimes(t)?'':'Geen gelopen tijden opgeslagen.'}</span></div>`:''}${t.sets.map((s,i)=>`<div class="setedit"><strong>${esc(setName(s))}</strong><div class="muted">Streeftijd: ${esc(displayTarget(s,t.log,i))}</div><div class="grid">${Array.from({length:Number(s.reps)||0},(_,j)=>`<div><label>${s.label?esc(s.label)+' · ':''}Herhaling ${j+1}</label><input data-log-set="${i}" data-log-rep="${j}" value="${esc(t.log?.times?.[i]?.[j]||'')}" placeholder="${s.kind==='minutes'?'Gelopen duur (min:sec)':'Bijv. 28,3'}"></div>`).join('')}</div></div>`).join('')}${(t.strength||[]).map((s,i)=>`<div class="setedit"><strong>${esc(s.name)} · ${esc(s.sets)}</strong><p class="muted">${esc(s.notes)}</p>${logWeightEntries(t,i)}<label>Overige uitvoering / oude notities (optioneel)</label><input data-strength-log="${i}" value="${esc(t.log?.strength?.[i]||'')}" placeholder="Bijv. techniek of RIR"></div>`).join('')}<label>Opmerkingen</label><textarea id="comment" placeholder="Benen, herstel, omstandigheden…">${esc(t.log?.comment||'')}</textarea><div class="footer-actions"><button type="button" data-close="logDialog">Annuleren</button><button type="submit" class="primary">Resultaten opslaan</button></div></form>`;insights.editor(d.querySelector('form'),KEY,t);d.showModal()}
function importTable(raw){let lines=raw.trim().split(/\r?\n/).filter(x=>x.trim());if(lines.length<2){alert('Voeg minimaal een kopregel en een afstand toe.');return}let delim=lines[0].includes('\t')?'\t':lines[0].includes(';')?';':',';function split(line){let result=[],value='',q=false;for(let i=0;i<line.length;i++){let c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){value+='"';i++}else q=!q}else if(c===delim&&!q){result.push(value.trim());value=''}else value+=c}result.push(value.trim());return result}let grid=lines.map(split);if(grid.some(row=>row.some(v=>/^(?:%|percentage|intensiteit|tempo\s*\(%\))$/i.test(v)))){try{let p=paceFromGrid(grid);if(p){commitPaces(p);return}}catch(err){alert(err.message);return}}let cols=split(lines[0]).slice(1).map(c=>percentNumber(c)!==null?percentNumber(c)+'%':c);if(!cols.length||cols.some(c=>!c||['__proto__','constructor','prototype'].includes(c))||new Set(cols).size!==cols.length){alert('Gebruik unieke, niet-lege tempokolommen.');return}let rows=lines.slice(1).map(l=>{let a=split(l),distance=Number(a[0].replace(/\s*m$/i,''));return {distance,values:Object.fromEntries(cols.map((c,i)=>[c,paceSeconds(a[i+1])]))}});if(rows.some(r=>!Number.isFinite(r.distance)||r.distance<=0)||new Set(rows.map(r=>r.distance)).size!==rows.length){alert('Afstanden moeten positieve, unieke getallen zijn.');return}if(rows.some(r=>Object.values(r.values).some(v=>!validTime(v)))){alert('De tabel bevat ongeldige tijden. Gebruik positieve seconden of minuten:seconden.');return}try{commitPaces({cols,rows})}catch(err){alert(err.message)}}
function importBlankPaces(){
  if(db.paces.rows.length) return;
  if(db.paces.cols.length && !confirm('Je lege tempokolommen vervangen door de kolommen van de blanco tabel?')) return;
  const cols=Array.from({length:15},(_,i)=>(65+i*2.5)+'%');
  const rows=[60,80,100,150,200,250,300,400,500,600].map(distance=>({distance,values:{}}));
  commitPaces({cols,rows});
  document.querySelector('[data-pace-row="0"][data-pace-col="100%"]')?.focus();
}
function commitPaces(p){if(!p.rows.length||!validBackup({...db,paces:p}))throw Error('Tempotabel bevat ongeldige of dubbele afstanden, kolommen of tijden.');if(db.paces.rows.length&&!confirm('Huidige tempotabel vervangen?'))return;db.paces=p;save();render()}
function changeTab(t){
  if(trainerMode&&t!=='team'&&(!team?.isCoach()||!['scheduleImport','race'].includes(t)))return;
  if(tab==='core'&&t!=='core')core?.leave();
  if(tab!==t)window.strideUsage.record(trainerMode&&t==="team"?"trainer":t);
  tab=t;
  render();
  team?.onTab();
}
function trainingsFrom(schedule) {
  if(!Array.isArray(schedule.trainings))return [];
  const existing=new Map(db.trainings.map(t=>[t.id,t]));
  return schedule.trainings.flatMap((source,index)=>{
    const id='coach:'+schedule.id+':'+index;
    if(!source||typeof source!=='object')return [];
    const old=existing.get(id);
    if(old){
      if(!source.updateId||old.updateId===source.updateId||old.log||weightRecords().some(w=>w.trainingId===id))return [];
      return [{...old,name:source.name,start:source.start,date:strengthSchedule({...source},importGroup).date,notes:source.notes,updateId:source.updateId}];
    }
    const training=strengthSchedule({...source,id,log:null},importGroup);
    if(training.variants?.[importGroup]) {
      training.sets=training.variants[importGroup];
      training.variant=importGroup;
    }
    return [training];
  });
}
function addCoachSchedule(schedule) {
  const trainings=trainingsFrom(schedule);
  if(!trainings.length)return 0;
  const ids=new Set(trainings.map(t=>t.id)),replace=db.trainings.filter(t=>ids.has(t.id));
  if(replace.length&&!confirm('Wijzigingen toepassen op '+replace.length+' geplande trainingen? Datum, starttijd, naam en instructies worden bijgewerkt. Eigen wijzigingen in die velden worden vervangen.'))return 0;
  const next={...db,trainings:db.trainings.filter(t=>!ids.has(t.id)).concat(trainings),notified:(db.notified||[]).filter(id=>!ids.has(id))};
  if(!validBackup(next)||new Blob([JSON.stringify(next)]).size>2097152) {
    alert('Dit schema kan niet volledig worden toegevoegd. Het schema is ongeldig of je planning is te groot.');
    return 0;
  }
  db=next;
  save();
  return trainings.filter(isScheduled).length;
}
async function publishSchedule(form) {
  if(publishing||!trainerMode||!team?.isCoach())return;
  const title=form.elements.title.value.trim();
  const status=form.querySelector('#publishStatus');
  const trainings=importDraft.filter(t=>t.chosen).map(({id,source,warnings,chosen,altUsed,log,...training})=>training);
  if(title.length<2||!trainings.length) {status.textContent='Vul een naam in en selecteer trainingen.';return}
  if(trainings.length>250||new Blob([JSON.stringify(trainings)]).size>510000) {
    status.textContent='Dit schema is te groot. Publiceer het in delen van maximaal 250 trainingen.';return;
  }
  if(!validBackup({paces:{cols:[],rows:[]},trainings:trainings.map((t,i)=>({...t,id:String(i)}))})){
    status.textContent='Het schema bevat ongeldige trainingen. Controleer het importresultaat.';return;
  }
  const token=importToken;
  const submit=form.querySelector('button[type="submit"]');
  publishing=true;
  submit.disabled=true;
  status.textContent='Publiceren…';
  let error;
  try { error=await team.publish(title,trainings); }
  finally { publishing=false;submit.disabled=false; }
  if(token!==importToken)return;
  if(error) {status.textContent=error;return}
  importDraft=[];
  importMessages=['Schema gepubliceerd voor je gekoppelde atleten.'];
  render();
}
async function shareApp(){
  const url=location.origin+'/';
  const status=$('#shareStatus');
  try{
    await navigator.clipboard.writeText(url);
    status.textContent='Link gekopieerd.';
    return;
  }catch{
    // Some browsers block the Clipboard API but allow copying a selected field.
  }
  status.textContent='';
  const link=document.createElement('input');
  link.readOnly=true;
  link.value=url;
  link.setAttribute('aria-label','Deelbare link');
  status.append(link);
  link.select();
  let copied=false;
  try{copied=document.execCommand('copy')}catch{}
  if(copied){
    status.textContent='Link gekopieerd.';
    $('#view [data-share]')?.focus();
  }else{
    status.prepend('Kopieer deze link: ');
  }
}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let a=b.dataset;if(a.preset){openTraining(null,selected);$('#ttype').value=a.preset;$('#tname').value=a.preset==='Kracht'?'Krachttraining':a.preset;$('#tname').select()}else if('share'in a){void shareApp()}else if(b.id==='newTop'||'addDay'in a)openTraining(null,tab==='plan'?today():selected);else if('addLogWeight'in a){b.insertAdjacentHTML('beforebegin',logWeightRow())}else if('removeLogWeight'in a){b.closest('[data-log-weight-row]').remove()}else if(a.tab)changeTab(a.tab);else if(a.trainingView)changeTrainingView(a.trainingView);else if(a.tableView){tableView=a.tableView;weightEdit=null;weightMessage='';render()}else if(a.weightEdit){weightEdit=weightRecords().find(w=>w.id===a.weightEdit)||null;if(weightEdit){weightDate=weightEdit.date;weightMessage='';render();document.querySelector('.weight-entry-collapse')?.scrollIntoView({block:'start'})}}else if('weightCancel'in a){weightEdit=null;render()}else if(a.weightDelete){if(confirm('Deze gewichtenregistratie verwijderen?')){db.weights=weightRecords().filter(w=>w.id!==a.weightDelete);weightEdit=null;weightMessage='Registratie verwijderd.';save();render()}}else if(a.openWeights){weightDate=a.openWeights;tableView='weights';weightEdit=null;weightMessage='';changeTab('pace');window.scrollTo(0,0)}else if(a.day){selected=a.day;render()}else if('week'in a){selected=shift(selected,Number(a.week));render()}else if('today'in a){selected=today();render()}else if(a.edit)openTraining(a.edit);else if(a.log)openLog(a.log);else if(a.clearLogTimes)clearLogTimes(a.clearLogTimes);else if(a.close)$('#'+a.close).close();else if('addStrength'in a){editStrength.push({name:'',sets:'',notes:''});renderStrengthEdit()}else if('removeStrength'in a){editStrength.splice(Number(a.removeStrength),1);renderStrengthEdit()}else if('addSet'in a){editSets.push({reps:1,distance:200,pace:'',rest:'',manual:''});renderSets()}else if('removeSet'in a){editSets.splice(Number(a.removeSet),1);renderSets()}else if('delete'in a){if(confirm('Training verwijderen?')){db.trainings=db.trainings.filter(t=>t.id!==editId);for(let w of weightRecords())if(w.trainingId===editId){delete w.trainingId;delete w.exerciseIndex}save();$('#trainingDialog').close();render()}}else if(a.variant)setImportVariant(a.variant);else if('parseText'in a){let raw=$('#scheduleText').value;if(raw.trim())processSchedules([],raw)}else if('commitSchedule'in a)commitSchedules();else if('clearSchedule'in a){importDraft=[];importMessages=[];render()}else if('blankPaces'in a)importBlankPaces();else if('import'in a)importTable($('#paste').value);else if('col'in a){let c=prompt('Naam van tempo of intensiteit (bijv. 90%):')?.trim();if(c&&!['__proto__','constructor','prototype'].includes(c)&&!db.paces.cols.includes(c)){let pct=percentNumber(c);if(pct!==null)c=pct+'%';if(db.paces.cols.includes(c))return;db.paces.cols.push(c);if(pct!==null&&pct!==100)for(let r of db.paces.rows)if(Number.isFinite(parseTime(r.values['100%'])))r.values[c]=excelTime(parseTime(r.values['100%'])/(pct/100));save();render()}}else if('distance'in a){let n=Number(prompt('Afstand in meters:'));if(Number.isFinite(n)&&n>0&&n<=100000&&!db.paces.rows.some(r=>r.distance===n)){if(!db.paces.cols.length)db.paces.cols=defaultPaceCols();db.paces.rows.push({distance:n,values:{}});save();render()}}else if('removeCol'in a){if(confirm('Tempo verwijderen?')){db.paces.cols=db.paces.cols.filter(c=>c!==a.removeCol);db.paces.rows.forEach(r=>delete r.values[a.removeCol]);save();render()}}else if('removeRow'in a){if(confirm('Afstand verwijderen?')){db.paces.rows.splice(Number(a.removeRow),1);save();render()}}else if('enable'in a)enable();else if('recover'in a){try{let x=JSON.parse(localStorage.getItem(KEY+'-recovery')||'null');if(!validBackup(x))throw Error();if(confirm('Vorige lokale versie herstellen? Exporteer eerst je huidige gegevens als je ze wilt bewaren.'))restoreBackup(x)}catch{alert('Geen geldige vorige lokale versie beschikbaar.')}}else if('backup'in a){let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));link.download='stride-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}});
document.addEventListener('input',e=>{let a=e.target.dataset;if('strengthIndex'in a){editStrength[Number(a.strengthIndex)][a.strengthField]=e.target.value}if('si'in a){editSets[Number(a.si)][a.field]=e.target.value;let p=$('#preview-'+a.si);if(p)p.textContent='Streeftijd: '+displayTarget(editSets[Number(a.si)])}});
document.addEventListener('change',async e=>{let a=e.target.dataset;if(e.target.id==='weightDate'){weightDate=e.target.value;return}if(a.lw==='mode'){let kg=e.target.closest('[data-log-weight-row]').querySelector('[data-lw=kg]');kg.disabled=['body','band'].includes(e.target.value);if(kg.disabled)kg.value='';return}if(a.wfield==='mode'){let kg=e.target.closest('tr').querySelector('[data-wfield=kg]');kg.disabled=['body','band'].includes(e.target.value);if(kg.disabled)kg.value='';return}if(e.target.id==='scheduleFiles'&&e.target.files.length){processSchedules([...e.target.files]);return}if(e.target.id==='importYear'){let n=Number(e.target.value);if(n>=2000&&n<=2100)importYear=n;else e.target.value=importYear;return}if('importChoice'in a){importDraft[Number(a.importChoice)].chosen=e.target.checked;let n=draftChoiceCount();document.querySelectorAll('[data-commit-schedule]').forEach((b,i)=>{b.disabled=!n;b.textContent=i?`Voeg ${n} trainingen toe`:`Voeg ${n} toe`});const publish=$('#publishSchedule button');if(publish)publish.disabled=!n||publishing;return}if('si'in a){editSets[Number(a.si)][a.field]=e.target.value;let p=$('#preview-'+a.si);if(p)p.textContent='Streeftijd: '+displayTarget(editSets[Number(a.si)])}if('paceRow'in a){let r=db.paces.rows[Number(a.paceRow)],v=paceSeconds(e.target.value);if(!validTime(v)){alert('Vul een positieve tijd in, bijvoorbeeld 64 of 1:04.');e.target.value=r.values[a.paceCol]||'';return}if(a.paceCol==='100%'&&!v&&r.values['100%']&&!confirm('100%-tijd wissen? De berekende percentage-tijden worden ook gewist.')){e.target.value=r.values['100%'];return}e.target.value=v;r.values[a.paceCol]=v;if(a.paceCol==='100%'){recalculatePace(r,db.paces.cols);save();render()}else save()}if('distanceIndex'in a){let n=Number(e.target.value),i=Number(a.distanceIndex);if(Number.isFinite(n)&&n>0&&n<=100000&&!db.paces.rows.some((r,j)=>r.distance===n&&i!==j)){db.paces.rows[i].distance=n;save()}else render()}if(e.target.id==='csv'&&e.target.files[0]){let file=e.target.files[0];try{if(/\.xlsx?$/i.test(file.name))await importExcelPaces(file);else importTable(await file.text())}catch(err){alert(err.message||'Excel-bestand kon niet worden verwerkt.')}finally{e.target.value=''}}if(e.target.id==='backup'&&e.target.files[0]){try{let x=JSON.parse(await e.target.files[0].text());if(!validBackup(x))throw Error();if(confirm('Huidige gegevens vervangen?'))restoreBackup(x)}catch{alert('Ongeldige back-up.')}}});
document.addEventListener('submit',e=>{if(e.target.method==='dialog')return;e.preventDefault();if(e.target.id==='publishSchedule'){void publishSchedule(e.target);return}if(e.target.id==='weightsForm'){saveWeightForm();return}if(e.target.id==='trainingForm'){let old=getT(editId),t={id:editId||uid(),name:$('#tname').value.trim(),date:$('#tdate').value,start:$('#tstart').value,duration:Number($('#tduration').value),delay:Number($('#tdelay').value),type:$('#ttype').value,notes:$('#tnotes').value,sets:editSets.map(s=>({...s,reps:Number(s.reps),distance:Number(s.distance)})),strength:editStrength.map(x=>({name:x.name.trim(),sets:x.sets.trim(),notes:x.notes.trim()})),log:old?.log||null};if(!t.name||t.sets.some(s=>!Number.isInteger(s.reps)||s.reps<1||s.reps>100||!Number.isFinite(s.distance)||s.distance<=0||s.distance>100000||!validTime(s.manual??''))||t.strength.some(x=>!x.name||!x.sets)){alert('Vul geldige onderdelen, positieve streeftijden en namen van oefeningen in.');return}if(old){if(old.minuteEdited||/^minutenlopen\b/im.test(old.notes||'')&&variantSignature(t.sets)!==variantSignature(saturdaySession(old,db.importGroup).sets))t.minuteEdited=true;const strengthDate=strengthDateFor(old);if(old.manualStrengthDate||(strengthDate&&(t.date!==old.date||t.type!==old.type)))t.manualStrengthDate=true;else if(strengthDate){t.strengthDate=strengthDate;t.strengthGroup=old.strengthGroup||'general'}if(old.variants){t.variants=old.variants;t.variant=old.variant}let strengthChanged=JSON.stringify(old.strength||[])!==JSON.stringify(t.strength);if(strengthChanged&&(old.log||weightRecords().some(w=>w.trainingId===old.id))){alert('Krachtoefeningen van een geregistreerde training kunnen niet worden gewijzigd. Maak zo nodig een nieuwe training.');return}if(old.log&&variantSignature(old.sets)!==variantSignature(t.sets)){if(!confirm('Trainingsonderdelen wijzigen verwijdert de oude evaluatie. Doorgaan?'))return;t.log=null}db.trainings=db.trainings.map(x=>x.id===t.id?t:x);if(t.type==='Wedstrijd'&&db.races){db.races=db.races.map(r=>r.id==='training:'+t.id?{...r,date:t.date,time:t.start}:r)}for(let w of weightRecords())if(w.trainingId===t.id)w.date=t.date;db.notified=db.notified.filter(x=>x!==t.id)}else db.trainings.push(t);selected=t.date;save();$('#trainingDialog').close();render()}if(e.target.id==='logForm'){let original=getT(logId),t=saturdaySession(original,db.importGroup),times=t.sets.map(s=>Array(s.reps).fill(''));document.querySelectorAll('[data-log-set]').forEach(x=>times[Number(x.dataset.logSet)][Number(x.dataset.logRep)]=x.value.trim());if(times.flat().some(v=>v&&!Number.isFinite(parseTime(v)))){alert('Gebruik seconden of minuten:seconden voor de gelopen tijden.');return}let loggedWeights=collectLogWeights(t);if(loggedWeights===null)return;const outcome=$('#outcome23').value;if(outcome==='Overgeslagen'&&(times.flat().some(Boolean)||loggedWeights.length)){alert('Deze training heeft resultaten. Kies Aangepast of Afgerond.');return}db.weights=weightRecords().filter(w=>w.trainingId!==t.id).concat(loggedWeights);t.log={outcome,feeling:$('#logForm input[name=experience]:checked')?.value||'Overgeslagen',times,strength:Array.from(document.querySelectorAll('[data-strength-log]'),x=>x.value.trim()),comment:$('#comment').value,targets:t.log?.targets||t.sets.map(target),estimatedTargets:t.log?.targets?(t.log.estimatedTargets||[]):t.sets.map(s=>resolveTarget(s).estimated),completed:new Date().toISOString()};if(original!==t)Object.assign(original,t);save();try{localStorage.removeItem(insights.draftKey(KEY,t))}catch{};$('#logDialog').close();render()}});
async function syncPush(){if(!server||!sw)return;try{let sub=await sw.pushManager.getSubscription();if(!sub)return;let response=await fetch('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subscription:sub.toJSON(),jobs:scheduledTrainings().filter(t=>!t.log&&schedule(t)>Date.now()).map(t=>({id:t.id,title:t.name,at:schedule(t)}))})});if(!response.ok)throw Error('Pushplanning geweigerd');return true}catch{return false}}
async function enable(){if(!('Notification'in window)){alert('Deze browser ondersteunt hier geen systeemmeldingen.');return}try{let p=await Notification.requestPermission();if(p!=='granted'){alert('Meldingen zijn niet toegestaan. Controleer je browserinstellingen.');return}if(server&&sw){let info=await fetch('/api/key').then(r=>r.json());let bytes=Uint8Array.from(atob(info.key.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(info.key.length/4)*4,'=')),c=>c.charCodeAt(0));let sub=await sw.pushManager.getSubscription();if(!sub)await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});if(!await syncPush())throw Error('De pushserver kon de planning niet opslaan.');alert('Meldingen zijn geactiveerd.')}else{alert('Meldingen zijn toegestaan. Houd de lokale app geopend voor reminders.')}render()}catch(err){alert('Meldingen activeren is niet gelukt: '+err.message)}}
async function tick(){if(trainerMode||reminderBusy||cloud?.isLoading())return;reminderBusy=true;try{let now=Date.now();for(let t of sortTs(scheduledTrainings())){let at=schedule(t);if(t.log||db.notified.includes(t.id)||!(at<=now&&now-at<6*3600000))continue;let delivered=false,hasPush=false;try{hasPush=server&&sw&&!!(await sw.pushManager.getSubscription())}catch{}if(!hasPush&&'Notification'in window&&Notification.permission==='granted'){try{if(sw)await sw.showNotification('Hoe ging je training?',{body:t.name+' · Vul je resultaten in.',tag:t.id,data:{id:t.id}});else{let n=new Notification('Hoe ging je training?',{body:t.name+' · Vul je resultaten in.'});n.onclick=()=>{window.focus();if(!document.querySelector('dialog[open]'))openLog(t.id)}}delivered=true}catch{}}if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]')){openLog(t.id);delivered=true}if(delivered){db.notified.push(t.id);save()}}}finally{reminderBusy=false}}
if(window.createStrideCore)core=window.createStrideCore({escape:esc,currentKey:()=>KEY});
if(window.createStrideTeam)team=window.createStrideTeam({
  escape:esc,fmtDate,dayObj,dateKey,today,showTime,uid,validMeet,setName,isScheduled,saturdaySession,
  tab:()=>tab,trainerMode:()=>trainerMode,roleChanged:teamRoleChanged,openAccount:mode=>cloud?.show(mode),go:changeTab,
  races:()=>db.races||[],calendarRaces,
  saveRaces:(races,edited)=>{
    const next={...db,races};
    const training=edited && db.trainings.find(t=>t.type==='Wedstrijd' && 'training:'+t.id===edited.id);
    if(training && (training.date!==edited.date || training.start!==edited.time)){
      next.trainings=db.trainings.map(t=>t===training?{...t,date:edited.date,start:edited.time}:t);
      next.weights=weightRecords().map(w=>w.trainingId===training.id?{...w,date:edited.date}:w);
      next.notified=db.notified.filter(id=>id!==training.id);
    }
    if(!validBackup(next)||new Blob([JSON.stringify(next)]).size>2097152){
      alert('Je wedstrijd kon niet worden opgeslagen. Je kalender of accountopslag is vol.');
      return false;
    }
    db=next;
    save();
    return true;
  },
  remaining:schedule=>trainingsFrom(schedule).filter(isScheduled).length,
  previewSchedule:list=>list.filter(t=>t&&typeof t==='object').map(t=>strengthSchedule(t,importGroup)).filter(isScheduled),addSchedule:addCoachSchedule
});
updateMode();
render();if(window.createStrideAccount){cloud=window.createStrideAccount({
  trainerMode:()=>trainerMode,
  accountChanged:(user,client)=>{strideConnect23(user,client);team?.accountChanged(user,client);updateMode();void window.strideUsage.accountChanged(user,client,trainerMode&&tab==="team"?"trainer":tab)},
  get:()=>db,uid,valid:validBackup,safeRefresh:()=>!document.querySelector('dialog[open]')&&!importBusy&&['today','plan','log','settings','team','race'].includes(tab)&&!document.querySelector('[data-team-form=meet]')&&!document.activeElement?.matches('input,textarea,select'),canRefreshManually:()=>!document.querySelector('dialog[open]')&&!importBusy,switch:(data,newKey)=>{const same=KEY===newKey;if(same)data.notified=db.notified||[];KEY=newKey;db=data;importToken++;importDraft=[];importMessages=[];importBusy=false;importGroup=db.importGroup==='u20'?'u20':'general';weightEdit=null;weightMessage='';editId=null;logId=null;document.querySelectorAll('dialog[open]:not(#accountDialog)').forEach(d=>d.close());if(!same){variantMessage='';core?.leave();tab=trainerMode?'team':'today';selected=today();tableView='pace'}render()}});void cloud.start()}else{document.querySelector('[data-account-status]').textContent='Accountfunctie kon niet laden. Vernieuw de pagina.';document.querySelector('[data-account-open]').disabled=true}if(startupWarning){let n=document.createElement('p');n.className='notice';n.textContent=startupWarning;document.querySelector('main').prepend(n)}if(location.protocol!=='file:'&&'serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(async registration=>{if(!registration)return;const check=()=>{if(document.visibilityState==='visible')void registration.update().catch(()=>{})};document.addEventListener('visibilitychange',check);window.addEventListener('online',check);setInterval(check,60000);sw=await navigator.serviceWorker.ready;if(tab==='settings')render()}).catch(()=>{})}let id=new URLSearchParams(location.search).get('log');if(!trainerMode&&id&&getT(id)&&isScheduled(getT(id))){openLog(id);history.replaceState(null,'',location.pathname)}setInterval(tick,15000);tick();})();
