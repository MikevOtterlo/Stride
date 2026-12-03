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
  dialog.querySelector('p').textContent = 'Het dashboard toont uitsluitend accounts zonder beheerdersrechten en hun gebruik.';
  const overview = document.createElement('section');
  overview.innerHTML = `<style>
    #usageDialog .usage-tabs {display:flex;gap:.3rem;margin:1rem 0;padding:.25rem;background:#edf6f3;border-radius:.8rem}
    #usageDialog .usage-tabs button {flex:1;background:transparent;color:#193e37;border:0;border-radius:.6rem;font-weight:700}
    #usageDialog .usage-tabs button[aria-selected="true"] {background:#155f54;color:white}
    #usageDialog .usage-metrics div {border:0;border-top:3px solid #197669;background:#edf6f3;color:#193e37;padding:clamp(.45rem,2vw,1rem);overflow-wrap:anywhere}
    #usageDialog .usage-metrics strong {font-variant-numeric:tabular-nums;font-size:clamp(1.35rem,4vw,2.1rem)}
    .usage-panels {display:grid;grid-template-columns:1fr 1.4fr;gap:.85rem;margin:1rem 0 1.5rem}
    .usage-panel {border:1px solid #c9dcd7;border-radius:.85rem;padding:1rem;background:#fff;color:#193e37;min-width:0}
    #usageDialog .usage-panel h3 {margin:0 0 .75rem;color:inherit}
    .usage-track {display:block;background:#dce9e5;height:.5rem;border-radius:1rem;overflow:hidden}
    .usage-fill {display:block;height:100%;background:#197669;border-radius:inherit}
    .usage-line {display:flex;justify-content:space-between;gap:.75rem;font-size:.88rem;margin:.7rem 0 .25rem}
    .usage-line b {white-space:nowrap;font-variant-numeric:tabular-nums}
    .usage-breakdown {width:100%;border-collapse:collapse}
    #usageDialog .usage-breakdown :is(th,td) {text-align:right;padding:.65rem .45rem;font-variant-numeric:tabular-nums}
    #usageDialog .usage-breakdown :is(th,td):first-child {text-align:left;width:48%}
    .usage-breakdown .usage-track {margin-top:.35rem}
    .usage-account-chart {white-space:normal;text-align:left;background:#edf6f3;color:#193e37;border-radius:.75rem;padding:.85rem}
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
    </style><div class="usage-metrics"></div>
    <div class="usage-panels"><section class="usage-panel"><h3>Actieve accounts</h3><div data-active-chart></div></section>
    <section class="usage-panel"><h3>Meest gebruikte functies</h3><div data-feature-chart></div></section></div><h3>Accounts</h3>
    <p>Een opening telt bij online aanmelden, laden of herladen van de app en bij terugkeer na 30 minuten op de achtergrond. De meting loopt vanaf 2 december 2026.</p>
    <label>Zoek een account <input type="search" placeholder="E-mailadres" autocomplete="off"></label>
    <div class="usage-table"><table><thead><tr><th>E-mailadres</th><th>Aangemaakt</th><th>Openingen in periode</th><th>Laatste gemeten opening</th><th>Functiegebruik</th></tr></thead><tbody></tbody></table></div>
    <h3>Gebruik per functie</h3><p>Dit overzicht telt het gebruik door accounts zonder beheerdersrechten.</p>`;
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
  for (const [key,label] of [['athlete','Atleten'],['trainer','Trainers']]) {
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
    const next = event.key === 'Home' ? items[0] : event.key === 'End' ? items[1] : items.find(item=>item !== event.target);
    next.focus();
    next.click();
  };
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
    for (const account of accountsList.filter(a=>(a.email || '').toLowerCase().includes(search.value.trim().toLowerCase()))) {
      const row = accountBody.insertRow();
      for (const value of [account.email || 'Geen e-mailadres',date.format(new Date(account.registered)),account.opens,
        account.last_open ? time.format(new Date(account.last_open)) : 'Nog geen meting']) row.insertCell().textContent = value;
      const toggle = document.createElement('button');
      toggle.type = 'button';
      const expanded = expandedEmail === account.email;
      toggle.textContent = expanded ? 'Inklappen' : 'Bekijk functies';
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
        chart.append(heading);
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
    const current = ++generation;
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
    body.replaceChildren();
    status.textContent = 'Gegevens laden…';
    const args = {days:Number(period.value),account_group:group};
    metrics.replaceChildren();
    activeChart.replaceChildren();
    featureChart.replaceChildren();
    accountsList = [];
    accountBody.replaceChildren();
    const [{data,error},activity] = await Promise.all([client.rpc('stride_usage_report',args),client.rpc('stride_account_dashboard',args)]);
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
