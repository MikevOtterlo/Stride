window.strideUsage = (() => {
  const labels = {
    today:'Vandaag', plan:'Planning', scheduleImport:'Schema importeren of publiceren',
    log:'Logboek', pace:'Tempo & gewichten', race:'Wedstrijdkalender', core:'Core',
    team:'Mijn trainer', settings:'Instellingen', trainer:'Mijn atleten',
    athleteDashboard:'Dashboard van een atleet', trainingOpen:'Training bewerken',
    logOpen:'Training evalueren', weights:'Gewichtentabel', coreVideos:'Overzicht corevideo’s'
  };
  const button = document.querySelector('#usageButton');
  const dialog = document.querySelector('#usageDialog');
  const period = dialog.querySelector('select');
  period.prepend(new Option('Vandaag','1'));
  period.add(new Option('Altijd','0'));
  const status = dialog.querySelector('[role=status]');
  const body = dialog.querySelector('tbody');
  body.closest('table').classList.add('usage-breakdown');
  dialog.querySelector('h2').textContent = 'Beheerdersdashboard';
  dialog.querySelector('p').textContent = 'Testaccounts blijven verborgen. Je eigen account telt alleen mee in je trainingsgroep.';
  const overview = document.createElement('section');
  overview.innerHTML = `<style>
    #usageDialog .usage-tabs {display:flex;gap:.3rem;margin:1rem 0;padding:.25rem;background:#26272b;border-radius:.8rem}
    #usageDialog .usage-tabs button {flex:1;background:transparent;color:#f6f6f5;border:0;border-radius:.6rem;font-weight:700}
    #usageDialog .usage-tabs button[aria-selected="true"] {background:#fb824b;color:#191a1d}
    #usageDialog .usage-metrics div {border:0;border-top:3px solid #197669;background:#26272b;color:#f6f6f5;padding:clamp(.45rem,2vw,1rem);overflow-wrap:anywhere}
    #usageDialog .usage-metrics strong {font-variant-numeric:tabular-nums;font-size:clamp(1.35rem,4vw,2.1rem)}
    .usage-panels {display:grid;grid-template-columns:1fr 1.4fr;gap:.85rem;margin:1rem 0 1.5rem}
    .usage-panel {border:1px solid #414247;border-radius:.85rem;padding:1rem;background:#191a1d;color:#f6f6f5;min-width:0}
    #usageDialog .usage-panel h3 {margin:0 0 .75rem;color:inherit}
    .usage-track {display:block;background:#26272b;height:.5rem;border-radius:1rem;overflow:hidden}
    .usage-fill {display:block;height:100%;background:#fb824b;border-radius:inherit}
    .usage-line {display:flex;justify-content:space-between;gap:.75rem;font-size:.88rem;margin:.7rem 0 .25rem}
    .usage-line b {white-space:nowrap;font-variant-numeric:tabular-nums}
    .usage-breakdown {width:100%;border-collapse:collapse}
    #usageDialog .usage-breakdown :is(th,td) {text-align:right;padding:.65rem .45rem;font-variant-numeric:tabular-nums}
    #usageDialog .usage-breakdown :is(th,td):first-child {text-align:left;width:48%}
    .usage-breakdown .usage-track {margin-top:.35rem}
    .usage-account-chart {white-space:normal;text-align:left;background:#26272b;color:#f6f6f5;border-radius:.75rem;padding:.85rem}
    #usageDialog .admin-coach {display:block;margin:4px 0 0;color:#ff996d;font-size:13px;font-weight:550;white-space:normal;overflow-wrap:anywhere}
    #usageDialog .usage-account-chart .admin-coach {font-size:15px;margin:9px 0 16px}
    .usage-account-chart h4 {margin:0;color:inherit;overflow-wrap:anywhere}
    @media(max-width:600px){
      #usageDialog .usage-table table,#usageDialog .usage-table tbody,#usageDialog .usage-table tr {display:block;width:100%;min-width:0}
      #usageDialog .usage-table thead {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      #usageDialog .usage-table tr {margin-bottom:.75rem}
      #usageDialog .usage-table td {display:block;white-space:normal;overflow-wrap:anywhere}
      #usageDialog .usage-table td[data-field] {display:flex;justify-content:space-between;align-items:center;gap:.6rem;text-align:right}
      .usage-table td[data-field]::before {content:attr(data-field);text-align:left;font-size:.8rem}
      #usageDialog .usage-breakdown :is(td,th) {font-size:.8rem;padding:.45rem .2rem;white-space:normal;overflow-wrap:anywhere}
      #usageDialog .usage-breakdown {table-layout:fixed;min-width:0}
    }
    @media(max-width:600px){.usage-panels {grid-template-columns:1fr}}
    #usageDialog [hidden]{display:none!important}
    #usageDialog .usage-tabs button{min-width:0;padding:9px 5px;flex:1 1 auto}
    #usageDialog .admin-groups{overflow-wrap:anywhere;min-width:0}
    #usageDialog .admin-groups select{width:100%;max-width:100%;display:block;margin:7px 0}
    .admin-groups h3{margin:20px 0 6px}
    #usageDialog .admin-groups .group-note{color:#c1c3c9;font-size:13px;margin:6px 0 14px}
    .group-options{display:flex;flex-wrap:wrap;gap:6px}
    #usageDialog .group-options button[aria-pressed=true]{color:#ff996d;background:#372019;border-color:#da6129}
    .group-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:16px 0 10px}
    .group-stats div{display:grid;align-content:start;background:#26272b;border-radius:8px;padding:12px;font-size:13px;color:#d0d1d4}
    .group-stats strong{font-size:26px;color:white;font-variant-numeric:tabular-nums}
    #usageDialog .group-row{border-bottom:1px solid #44454a;padding:14px 0}
    .group-row summary{cursor:pointer;color:#f5f5f5}
    .group-row summary::marker{color:#ff8755}
    .group-row small{display:block;color:#c3c4ca;font-size:13px;margin:4px 0 0 17px}
    #usageDialog .group-row p{font-size:14px;color:#e3e3e5}
    .group-extra summary{font-weight:650}
    @media(max-width:550px){.group-stats{grid-template-columns:repeat(2,minmax(0,1fr))}#usageDialog .usage-tabs button{font-size:12px;padding:8px 3px}#usageDialog .usage-tabs{gap:2px;flex-wrap:wrap}}
    </style><div class="usage-metrics"></div>
    <div class="usage-panels"><section class="usage-panel"><h3>Actieve accounts</h3><div data-active-chart></div></section>
    <section class="usage-panel"><h3>Meest gebruikte functies</h3><div data-feature-chart></div></section></div><h3>Accounts</h3>
    <p>Een opening telt bij online aanmelden, laden of herladen van de app en bij terugkeer na 30 minuten op de achtergrond. De meting loopt vanaf 2 december 2026.</p>
    <label>Zoek een account <input type="search" placeholder="E-mailadres of trainer" autocomplete="off"></label>
    <div class="usage-table"><table><thead><tr><th>E-mailadres</th><th>Aangemaakt</th><th>Openingen in periode</th><th>Laatste gemeten opening</th><th>Dashboard</th></tr></thead><tbody></tbody></table></div>
    <h3>Gebruik per functie</h3><p>Alleen het gebruik van de geselecteerde groep telt mee.</p>`;
  status.before(overview);
  const tabs = document.createElement('div');
  tabs.className = 'usage-tabs';
  tabs.setAttribute('role','tablist');
  tabs.setAttribute('aria-label','Accountgroep');
  const panel = document.createElement('section');
  panel.id = 'usage-group-panel';
  panel.setAttribute('role','tabpanel');
  const breakdown = body.closest('table').parentElement;
  overview.before(tabs,panel);
  panel.append(overview,status,breakdown);
  let group = 'athlete';
  for (const [key,label] of [['athlete','Atleten'],['trainer','Trainers'],['groups','Trainingsgroepen']]) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = 'usage-tab-' + key;
    tab.textContent = label;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',panel.id);
    tab.setAttribute('aria-selected',String(key === group));
    tab.tabIndex = key === group ? 0 : -1;
    tab.onclick = () => {
      if (group === key) return;
      group = key;
      expandedEmail = undefined;
      search.value = '';
      for (const item of tabs.children) {
        item.setAttribute('aria-selected',String(item === tab));
        item.tabIndex = item === tab ? 0 : -1;
      }
      panel.setAttribute('aria-labelledby',tab.id);
      void report();
    };
    tabs.append(tab);
  }
  panel.setAttribute('aria-labelledby',tabs.firstElementChild.id);
  tabs.onkeydown = event => {
    const items = Array.from(tabs.children);
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? items[0] : event.key === 'End' ? items.at(-1) : items[(items.indexOf(event.target)+(event.key==='ArrowRight'?1:-1)+items.length)%items.length];
    next.focus();
    next.click();
  };
  const groupView=document.createElement('section');
  groupView.className='admin-groups';
  panel.prepend(groupView);
  let groupData=[],coachId='',onlyStars=false;
  function addNode(parent,tag,txt,cls){
    const elem=document.createElement(tag);
    if(txt!=null)elem.textContent=txt;
    if(cls)elem.className=cls;
    parent.append(elem);
    return elem;
  }
  function showGroup(){
    groupView.replaceChildren();
    const coach=groupData.find(c=>c.id===coachId)||groupData[0];
    if(!coach){addNode(groupView,'p','Er zijn nog geen trainers.');return}
    coachId=coach.id;
    const label=addNode(groupView,'label','Kies een trainer');
    const select=addNode(label,'select');
    select.id='group-coach';
    groupData.forEach(c=>select.add(new Option(c.name+' · '+c.email,c.id,false,c.id===coachId)));
    select.onchange=()=>{coachId=select.value;onlyStars=false;showGroup();groupView.querySelector('select').focus({preventScroll:true})};
    addNode(groupView,'h3',coach.name+(coach.active?'':' · Inactief'));
    addNode(groupView,'p','Feedback voor de trainer · '+(coach.favoritesOnly?'Alleen favorieten':'Alle atleten')+(coach.adminLinked?' · Je telt mee in deze groep.':''),'group-note');
    const fav=coach.members.filter(m=>m.favorite),members=onlyStars?fav:coach.members;
    const switches=addNode(groupView,'div',null,'group-options');
    [ ['Alle atleten',coach.members.length],[coach.group||'Favorieten',fav.length] ].forEach(([name,n],i)=>{
      const b=addNode(switches,'button',(i?'★ ':'')+name+' ('+n+')');b.type='button';
      b.setAttribute('aria-pressed',String(onlyStars===!!i));
      b.onclick=()=>{onlyStars=!!i;showGroup();groupView.querySelectorAll('.group-options button')[i].focus({preventScroll:true})}
    });
    const sum=k=>members.reduce((n,m)=>n+m[k],0);
    const cards=addNode(groupView,'div',null,'group-stats');
    for(const [name,n] of [['Atleten',members.length],['Actief',members.filter(m=>m.opens).length],['App-openingen',sum('opens')],['Trainingen',sum('planned')],['Evaluaties',sum('done')],['Vanaf morgen gepland',sum('ahead')]]){
      const card=addNode(cards,'div');addNode(card,'strong',n);addNode(card,'span',name)
    }
    addNode(groupView,'p','Trainingen en evaluaties tellen per atleet op de trainingsdatum. Actief betekent minimaal één app-opening in de gekozen periode.','group-note');
    if(members.length){
      if(sum('planned'))drawBar(groupView,'Geëvalueerd',sum('done'),sum('planned'),Math.round(sum('done')*100/sum('planned'))+'%');
      const young=members.filter(m=>m.variant==='U18/U20').length;
      addNode(groupView,'p',members.filter(m=>m.variant==='Senioren').length+' senioren · '+young+' U18/U20','group-note');
    }
    addNode(groupView,'h3','Atleten in deze groep');
    if(!members.length)addNode(groupView,'p',onlyStars?'Geen favorieten in deze groep.':'Geen gekoppelde atleten.');
    const featureBars=(parent,list)=>{
      const totals=Object.entries(labels).map(([k,label])=>[label,list.reduce((a,m)=>a+Number(m.features[k]||0),0)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
      if(!totals.length)addNode(parent,'p','Geen functiegebruik gemeten in deze periode.');
      for(const [label,value] of totals)drawBar(parent,label,value,totals[0][1],value+' ×');
    };
    const short=d=>d?date.format(new Date(d+'T12:00:00Z')):'Nog geen';
    for(const m of members){
      const row=addNode(groupView,'details',null,'group-row');
      const summary=addNode(row,'summary');
      addNode(summary,'strong',(m.favorite?'★ ':'')+m.name+(m.self?' (jij)':''));
      addNode(summary,'small',m.variant+' · '+m.opens+'× geopend · '+m.done+'/'+m.planned+' geëvalueerd');
      addNode(row,'p',m.email);
      addNode(row,'p','Laatste app-opening · '+(m.last_open?time.format(new Date(m.last_open)):'Nog geen'));
      addNode(row,'p','Laatste geëvalueerde training · '+short(m.latest));
      addNode(row,'p','Volgende training · '+(m.next?[short(m.next.date),m.next.time,m.next.name].filter(Boolean).join(' · '):'Geen gepland'));
      addNode(row,'h4','Functiegebruik');featureBars(row,[m])
    }
    const section=(title)=>{const box=addNode(groupView,'details',null,'group-row group-extra');addNode(box,'summary',title);return box};
    const schedule=section('Gepubliceerde schema’s van de trainer ('+coach.schedules.length+')');
    if(!coach.schedules.length)addNode(schedule,'p','Geen schema’s gepubliceerd in deze periode.');
    for(const p of coach.schedules)addNode(schedule,'p',p.title+' · '+p.count+' trainingen · '+time.format(new Date(p.created)));
    const races=members.flatMap(m=>m.races.map(r=>({...r,athlete:m.name}))).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    const calendar=section('Wedstrijden vanaf vandaag ('+races.length+')');
    if(!races.length)addNode(calendar,'p','Geen wedstrijden ingevoerd.');
    for(const r of races)addNode(calendar,'p',[short(r.date),r.time,r.athlete,r.event,r.name,r.place].filter(Boolean).join(' · '));
    featureBars(section('Functiegebruik van de groep'),members);
  }
  const metrics = overview.querySelector('.usage-metrics');
  const activeChart = overview.querySelector('[data-active-chart]');
  const featureChart = overview.querySelector('[data-feature-chart]');
  function drawBar(chart, label, value, maximum, caption) {
    const line = document.createElement('div'), count = document.createElement('b');
    line.className = 'usage-line';
    count.textContent = caption;
    line.append(label,count);
    chart.append(line,barTrack(value,maximum));
  }
  function barTrack(value,maximum) {
    const track = document.createElement('span'), fill = document.createElement('span');
    track.className = 'usage-track';
    track.setAttribute('aria-hidden','true');
    fill.className = 'usage-fill';
    fill.style.width = (maximum ? 100 * value / maximum : 0) + '%';
    track.append(fill);
    return track;
  }
  const accountBody = overview.querySelector('tbody');
  const fields = Array.from(accountBody.closest('table').querySelectorAll('th'), th=>th.textContent);
  const search = overview.querySelector('input');
  const date = new Intl.DateTimeFormat('nl-NL',{dateStyle:'short',timeZone:'Europe/Amsterdam'});
  const time = new Intl.DateTimeFormat('nl-NL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Amsterdam'});
  let accountsList = [], visit, away = 0;
  let expandedEmail;
  function showAccounts() {
    accountBody.replaceChildren();
    for (const account of accountsList.filter(a=>[a.email,a.trainer_name].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))) {
      const row = accountBody.insertRow();
      for (const value of [account.email || 'Geen e-mailadres',date.format(new Date(account.registered)),account.opens,
        account.last_open ? time.format(new Date(account.last_open)) : 'Nog geen meting']) row.insertCell().textContent = value;
      const trainerText = account.trainer_name ? 'Trainer · '+account.trainer_name : 'Geen trainer gekoppeld';
      const identity = document.createElement('div');
      identity.textContent = account.email || 'Geen e-mailadres';
      identity.style.minWidth = '0';
      const coachName = document.createElement('small');
      coachName.className = 'admin-coach';
      coachName.textContent = trainerText;
      identity.append(coachName);
      row.cells[0].replaceChildren(identity);
      const toggle = document.createElement('button');
      toggle.type = 'button';
      const expanded = expandedEmail === account.email;
      toggle.textContent = expanded ? 'Inklappen' : 'Bekijk dashboard';
      toggle.setAttribute('aria-expanded',String(expanded));
      row.insertCell().append(toggle);
      Array.from(row.cells).forEach((cell,index)=>{cell.dataset.field = fields[index]});
      toggle.onclick = () => {
        expandedEmail = expanded ? undefined : account.email;
        const index = Array.from(accountBody.querySelectorAll('button')).indexOf(toggle);
        showAccounts();
        accountBody.querySelectorAll('button')[index]?.focus();
      };
      if (expanded) {
        const cell = accountBody.insertRow().insertCell();
        cell.colSpan = 5;
        const heading = document.createElement('h4');
        heading.textContent = 'Functiegebruik · ' + (account.email || 'Geen e-mailadres') + ' · ' + period.selectedOptions[0].text;
        const chart = document.createElement('section');
        chart.className = 'usage-account-chart';
        const linked = document.createElement('div');
        linked.className = 'admin-coach';
        linked.textContent = trainerText;
        chart.append(heading,linked);
        const counts = Object.entries(labels).map(([key,label])=>({label,uses:Number(account.features?.[key] || 0)}))
          .sort((a,b)=>b.uses-a.uses);
        for (const item of counts) drawBar(chart,item.label,item.uses,counts[0].uses,item.uses + ' ×');
        cell.append(chart);
      }
    }
    if (!accountBody.rows.length) {
      const cell = accountBody.insertRow().insertCell();
      cell.colSpan = 5;
      cell.textContent = 'Geen accounts gevonden.';
    }
  }
  search.oninput = showAccounts;
  function sendVisit() {
    if (client && visit && document.visibilityState === 'visible')
      Promise.resolve(client.rpc('stride_open_app',{visit_id:visit})).catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {away = Date.now();return;}
    if (client && away && Date.now()-away >= 1800000) visit = crypto.randomUUID();
    away = 0;
    sendVisit();
  });
  window.addEventListener('online',sendVisit);
  let client, generation = 0, request = 0;
  function record(feature) {
    if (client && Object.hasOwn(labels,feature)) {
      Promise.resolve(client.rpc('stride_record_feature',{f:feature})).catch(()=>{});
    }
  }
  async function accountChanged(user, nextClient, start) {
    overview.querySelector('.health23')?.remove();const current = ++generation;
    client = nextClient;
    visit = user ? crypto.randomUUID() : null;
    sendVisit();
    accountsList = [];
    expandedEmail = undefined;
    search.value = '';
    accountBody.replaceChildren();
    metrics.replaceChildren();
    activeChart.replaceChildren();
    featureChart.replaceChildren();
    groupData=[];coachId="";onlyStars=false;groupView.replaceChildren();
    button.hidden = true;
    dialog.close();
    body.replaceChildren();
    status.textContent = '';
    if (!user || !client) return;
    record(start);
    const result = await client.rpc('stride_usage_allowed');
    if (current === generation) button.hidden = result.data !== true;
  }
  async function report() {
    const current = generation, sequence = ++request;
    overview.querySelector('.health23')?.remove()
    Promise.all([client.rpc('stride_admin_overview_v3'),client.rpc('stride_actions23',{op:'health'})]).then(([r,h])=>{
     if(generation!==current||sequence!==request||!r?.data)return
     const panel=document.createElement('section');panel.className='health23 card'
     const v=r.data;addNode(panel,'h2','Gebruik en migratie')
     addNode(panel,'p','Actief vandaag / 7 / 30 dagen · '+[v.active1,v.active7,v.active30].join(' / ')+' · Nieuw in 30 dagen '+v.new30)
     addNode(panel,'p','Overgestapt '+v.migration.complete+' van '+v.migration.total+' · Nog te gaan '+(v.migration.total-v.migration.complete))
     const graph=addNode(panel,'details','');addNode(graph,'summary','Dagelijkse activiteit · 30 dagen')
     for(const day of v.days){const row=document.createElement('div');row.className='bar23';row.innerHTML='<span></span><progress></progress><b></b>';row.firstChild.textContent=day.date.slice(5);row.lastChild.textContent=day.active;row.children[1].max=Math.max(1,v.accounts);row.children[1].value=day.active;graph.append(row)}
     addNode(panel,'h3','Foutmeldingen · 30 dagen')
     addNode(panel,'p',h?.data?Object.entries({sync:'Synchronisatie',team:'Team',app:'App',storage:'Opslag',import:'Import'}).map(([k,label])=>label+' '+Number(h.data[k]||0)).join(' · '):'Niet beschikbaar')
     addNode(panel,'p','Privacy · Fouttellers bevatten alleen dag, categorie en aantal. De bovenstaande activiteits- en migratiecijfers sluiten beheerders en demoaccounts uit. Het accountoverzicht bevat e-mail, rol, koppelingen, app-openingen en functiegebruik.')
     overview.prepend(panel)
    })
    body.replaceChildren();
    status.textContent = 'Gegevens laden…';
    const args = {days:Number(period.value),account_group:group};
    metrics.replaceChildren();
    activeChart.replaceChildren();
    featureChart.replaceChildren();
    accountsList = [];
    accountBody.replaceChildren();
    const groupsOpen=group==='groups';
    overview.hidden=breakdown.hidden=groupsOpen;
    groupView.hidden=!groupsOpen;
    groupView.replaceChildren();
    if(groupsOpen){
      const response=await client.rpc('stride_admin_groups',{days:args.days});
      if(current!==generation||sequence!==request)return;
      if(response.error||!Array.isArray(response.data)){status.textContent='Groepen ophalen mislukt. Kies Vernieuwen.';return}
      groupData=response.data;status.textContent='';showGroup();return;
    }
    const [{data,error},activity] = await Promise.all([client.rpc('stride_usage_report',args),client.rpc('stride_admin_account_details',args)]);
    if (current !== generation || sequence !== request) return;
    if (!activity.error && Array.isArray(activity.data)) {
      accountsList = activity.data;
      const active = accountsList.filter(a=>Number(a.opens)>0).length;
      const total = accountsList.reduce((n,a)=>n+Number(a.opens),0);
      for (const [label,value] of [['Accounts',accountsList.length],['Actief in periode',active],['App-openingen',total]]) {
        const card = document.createElement('div'), number = document.createElement('strong');
        number.textContent = value;
        card.append(number,label);
        metrics.append(card);
      }
      if (accountsList.length) drawBar(activeChart,'Met een app-opening',active,accountsList.length,active + ' van ' + accountsList.length);
      else activeChart.textContent = 'Geen accounts in deze periode.';
      showAccounts();
    } else metrics.textContent = 'Accountoverzicht ophalen mislukt. Kies Vernieuwen.';
    if (error || !data?.length) {status.textContent = 'Ophalen mislukt. Probeer opnieuw.';return;}
    const accounts = Number(data[0].accounts);
    status.textContent = accounts + ' accounts in deze groep. Ongebruikt betekent nul gemeten openingen in deze periode.';
    const rows = new Map(data.map(row=>[row.feature,row]));
    const ranking = Object.entries(labels).map(([feature,label])=>({feature,label,uses:Number(rows.get(feature)?.uses || 0)}))
      .sort((a,b)=>b.uses-a.uses);
    const top = ranking.filter(item=>item.uses>0).slice(0,5);
    for (const item of top) drawBar(featureChart,item.label,item.uses,ranking[0].uses,item.uses + ' ×');
    if (!top.length) featureChart.textContent = 'Nog geen functiegebruik gemeten in deze periode.';
    for (const {feature,label,uses} of ranking) {
      const row = rows.get(feature);
      const tr = body.insertRow();
      const name = tr.insertCell();
      name.append(label,barTrack(uses,ranking[0].uses));
      for (const value of [uses,row?.people || 0,accounts-(row?.people || 0)]) tr.insertCell().textContent = value;
    }
  }
  button.onclick = () => {dialog.showModal();void report()};
  period.onchange = report;
  dialog.querySelector('[data-refresh]').onclick = report;
  document.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    const actions = {'[data-dashboard-athlete]':'athleteDashboard','[data-edit]':'trainingOpen','[data-log]':'logOpen','[data-table-view="weights"]':'weights','[data-core-guide]':'coreVideos'};
    for (const [selector,feature] of Object.entries(actions)) if (button.matches(selector)) record(feature);
  },true);
  return {record,accountChanged};
})();
