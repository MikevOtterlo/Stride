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
  dialog.querySelector('h2').textContent = 'Beheerdersdashboard';
  dialog.querySelector('p').textContent = 'Het accountoverzicht bevat alle geregistreerde accounts, inclusief je eigen account.';
  const overview = document.createElement('section');
  overview.innerHTML = `<div class="usage-metrics"></div><h3>Accounts</h3>
    <p>Een opening telt bij online aanmelden, laden of herladen van de app en bij terugkeer na 30 minuten op de achtergrond. De meting loopt vanaf 2 december 2026.</p>
    <label>Zoek een account <input type="search" placeholder="E-mailadres" autocomplete="off"></label>
    <div class="usage-table"><table><thead><tr><th>E-mailadres</th><th>Aangemaakt</th><th>Openingen in periode</th><th>Laatste gemeten opening</th><th>Functiegebruik</th></tr></thead><tbody></tbody></table></div>
    <h3>Gebruik per functie</h3><p>Dit overzicht telt het gebruik door accounts zonder beheerdersrechten.</p>`;
  status.before(overview);
  const metrics = overview.querySelector('.usage-metrics');
  const accountBody = overview.querySelector('tbody');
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
        const list = document.createElement('dl');
        list.className = 'account-feature-list';
        for (const [key,label] of Object.entries(labels).sort(([a],[b])=>(account.features[b]||0)-(account.features[a]||0))) {
          const term = document.createElement('dt'), count = document.createElement('dd');
          term.textContent = label;
          count.textContent = (account.features[key] || 0) + ' ×';
          list.append(term,count);
        }
        cell.append(heading,list);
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
    const args = {days:Number(period.value)};
    metrics.replaceChildren();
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
      showAccounts();
    } else metrics.textContent = 'Accountoverzicht ophalen mislukt. Kies Vernieuwen.';
    if (error || !data?.length) {status.textContent = 'Ophalen mislukt. Probeer opnieuw.';return;}
    const accounts = Number(data[0].accounts);
    status.textContent = accounts + ' accounts buiten beheer. Ongebruikt betekent nul gemeten openingen in deze periode.';
    const rows = new Map(data.map(row=>[row.feature,row]));
    for (const [feature,label] of Object.entries(labels)) {
      const row = rows.get(feature);
      const tr = body.insertRow();
      for (const value of [label,row?.uses || 0,row?.people || 0,accounts-(row?.people || 0)]) tr.insertCell().textContent = value;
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
