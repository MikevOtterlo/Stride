window.strideInsights=({esc,dayObj,dateKey,shift,fmtDate,today,parseTime})=>{
 const draftKey=(key,t)=>key+':draft:'+t.id
 function draft(key,t){
   try{let d=JSON.parse(localStorage.getItem(draftKey(key,t)));return d?.version===JSON.stringify([t.sets,t.strength,t.log])?d:null}catch{return null}
 }
 function editor(form,key,t){
   const mood=form.querySelector('.mood')
   const outcome=form.querySelector('#outcome23')
   const adjust=()=>{for(const r of mood.querySelectorAll('input'))r.required=outcome.value!=='Overgeslagen'}
   outcome.onchange=adjust;form.onreset=()=>queueMicrotask(adjust)
   const fields=[...form.querySelectorAll('input,textarea,select')],saved=draft(key,t)
   const status=document.createElement('p'); status.role='status'; form.querySelector('h2').after(status)
   if(saved&&saved.entries.length===fields.length){
    fields.forEach((f,i)=>{if(f.type==='radio'||f.type==='checkbox')f.checked=saved.entries[i];else f.value=saved.entries[i]})
    status.textContent='Concept hersteld op dit apparaat.'
   }
   adjust();form.oninput=()=>{
    try{
      localStorage.setItem(draftKey(key,t),JSON.stringify({version:JSON.stringify([t.sets,t.strength,t.log]),entries:fields.map(f=>['radio','checkbox'].includes(f.type)?f.checked:f.value)}))
      status.textContent='Concept opgeslagen op dit apparaat.'
    }catch{status.textContent='Geen opslag beschikbaar voor dit concept.';window.strideIncident?.('storage')}
   }
   const clear=document.createElement('button');clear.type='button';clear.textContent='Concept wissen'
   clear.onclick=()=>{if(confirm('Concept wissen en terug naar de opgeslagen evaluatie?')){localStorage.removeItem(draftKey(key,t));form.reset();status.textContent='Concept gewist.'}}
   status.after(clear)
 }
 function state(key,t){return draft(key,t)?'Concept':t.log?(['Aangepast','Overgeslagen'].includes(t.log.outcome)?t.log.outcome:'Afgerond'):t.date<today()?'Nog evalueren':'Gepland'}
 function month(sel,all){
   const first=sel.slice(0,8)+'01',d=dayObj(first),offset=(d.getDay()+6)%7
   d.setMonth(d.getMonth()+1);const next=dateKey(d)
   const days=[]
   for(let day=first;day<next;day=shift(day,1)){
    const list=all.filter(t=>t.date===day)
    days.push(`<button data-day="${day}" aria-pressed="${day===sel}" aria-label="${esc(fmtDate(day))}, ${list.length} trainingen" class="${list.length?'has-work':''}">${Number(day.slice(-2))}<small>${list.length?list.every(t=>t.log)?'✓':list.length:' '}</small></button>`)
   }
   return `<details class="month23" ${sessionStorage.getItem('month23')==='1'?'open':''}><summary>Maandoverzicht · ${esc(fmtDate(first,{month:'long',year:'numeric'}))}</summary><div class="row between"><button data-day="${shift(first,-1)}">Vorige maand</button><button data-day="${next}">Volgende maand</button></div><div class="days23">${'Ma Di Wo Do Vr Za Zo'.split(' ').map(x=>'<b>'+x+'</b>').join('')}${'<i></i>'.repeat(offset)}${days.join('')}</div><small>Aantal trainingen per dag · ✓ alles geëvalueerd</small></details>`
 }
 document.addEventListener('toggle',e=>{if(e.target.matches?.('.month23'))sessionStorage.setItem('month23',e.target.open?'1':'0')},true)
 function stats(all){
   const weeks=[3,2,1,0].map(n=>{
    const from=shift(today(),-((dayObj(today()).getDay()+6)%7)-7*n)
    const list=all.filter(t=>t.date>=from&&t.date<shift(from,7)),done=list.filter(t=>t.log).length
    return `<div class="bar23"><span>${esc(fmtDate(from,{day:'numeric',month:'short'}))}</span><progress max="${list.length||1}" value="${done}"></progress><b>${done}/${list.length}</b></div>`
   })
   return `<details class="card"><summary>Laatste vier weken · geëvalueerd / gepland</summary>${weeks.join('')}</details>`
 }
 function split(t,i){
   const times=(t.log.times[i]||[]).map(parseTime).filter(Number.isFinite)
   if(!times.length)return ''
   const avg=times.reduce((a,b)=>a+b,0)/times.length
   const goals=String(t.log.targets?.[i]||'').split(/[–-]/).map(parseTime)
   const n=x=>x.toFixed(2).replace('.',',')
   let delta=''
   if(goals.every(Number.isFinite)){
    const diff=avg-Math.max(Math.min(...goals),Math.min(Math.max(...goals),avg))
    delta=Math.abs(diff)<.005?' · binnen doel':' · '+n(Math.abs(diff))+' s '+(diff>0?'langzamer':'sneller')
   }
   return `<small>Gemiddeld ${n(avg)} s · ${times.length} gemeten${delta}</small>`
 }
 function chart(points,unit){
  if(!points.length)return ''
  const max=Math.max(...points.map(x=>x[1]),1)
  return points.map(([d,v])=>`<div class="bar23"><span>${esc(fmtDate(d,{day:'numeric',month:'short'}))}</span><progress max="${max}" value="${v}"></progress><b>${v.toLocaleString('nl-NL',{maximumFractionDigits:2})} ${unit}</b></div>`).join('')
 }
 function performances(rows){
  const per=new Map()
  for(const t of rows)for(const [i,s] of t.sets.entries()){
    if(s.kind==='minutes'||t.log.outcome==='Overgeslagen')continue
    const a=(t.log.times?.[i]||[]).map(parseTime).filter(Number.isFinite)
    if(!a.length)continue
    if(!per.has(s.distance))per.set(s.distance,[])
    per.get(s.distance).push([t.date,Math.min(...a)])
  }
  return !per.size?'':`<details class="card"><summary>Beste tijd per serie · laatste tien per afstand</summary>${[...per].map(([d,p])=>`<details><summary>${esc(d)} m</summary>${chart(p.slice(0,10).reverse(),'s')}</details>`).join('')}</details>`
 }
 return {month,editor,state,stats,split,draftKey,chart,performances}
}
window.strideMerge=(original,local,cloud)=>{
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 function pick(a,b,c){if(eq(b,c)||eq(a,c))return b;if(eq(a,b))return c;throw Error('Beide versies wijzigen dezelfde gegevens. Kies handmatig een versie.')}
 const out={}
 for(const k of ['paces','importGroup'])out[k]=pick(original[k],local[k],cloud[k])
 for(const k of ['trainings','weights','races']){
  const maps=[original,local,cloud].map(v=>new Map(v[k].map(x=>[x.id,x])))
  out[k]=[...new Set(maps.flatMap(m=>[...m.keys()]))].map(id=>pick(...maps.map(m=>m.get(id)))).filter(Boolean)
 }
 return out
}
;(()=>{
 let api,answers={},epoch=0
 const draw=()=>{
   for(const el of document.querySelectorAll('[data-logentry]')){
    if(el.querySelector('.reply23'))continue
    const text=answers[el.dataset.logentry];if(typeof text!=='string')continue
    const p=document.createElement('p');p.className='reply23';p.textContent='Je trainer · '+text;el.append(p)
   }
 }
 async function refresh(){
  if(!api)return
  const token=epoch
  const r=await api.rpc('stride_actions23',{op:'messages'})
  if(token!==epoch||!r?.data)return
  answers=r.data;document.querySelectorAll('.reply23').forEach(e=>e.remove());draw()
 }
 window.strideConnect23=(user,c)=>{
   epoch++;api=user?c:null;answers={};document.querySelectorAll('.reply23').forEach(e=>e.remove())
   if(api)void refresh()
 }
 const sent=new Set()
 window.strideIncident=k=>{
   if(!api||sent.has(k))return
   sent.add(k);Promise.resolve(api.rpc('stride_actions23',{op:'incident',payload:{kind:k}})).catch(()=>{})
 }
 window.addEventListener('error',()=>window.strideIncident('app'))
 new MutationObserver(draw).observe(document.querySelector('main'),{childList:true,subtree:true})
 document.addEventListener('click',async e=>{
  if(e.target.closest('[data-tab="log"]'))void refresh()
  if(e.target.closest('[data-version23]')){
   try{const reg=await navigator.serviceWorker.getRegistration();await reg.update();if(!reg.installing)alert('Updatecontrole uitgevoerd. Open de app opnieuw om de nieuwste versie te laden.')}
   catch{alert('Controle niet beschikbaar. Controleer je internetverbinding.')}
  }
 })
 if(navigator.serviceWorker?.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{
   const b=document.createElement('button');b.textContent='Update beschikbaar · opnieuw laden';b.className='primary';b.onclick=()=>{if(!document.querySelector('dialog[open]')&&confirm('Opnieuw laden? Bewaar eerst je wijzigingen.'))location.reload()};document.body.prepend(b)
 },{once:true})
})()
