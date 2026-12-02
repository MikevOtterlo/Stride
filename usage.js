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
  const status = dialog.querySelector('[role=status]');
  const body = dialog.querySelector('tbody');
  let client, generation = 0, request = 0;
  function record(feature) {
    if (client && Object.hasOwn(labels,feature)) {
      Promise.resolve(client.rpc('stride_record_feature',{f:feature})).catch(()=>{});
    }
  }
  async function accountChanged(user, nextClient, start) {
    const current = ++generation;
    client = nextClient;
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
    const {data,error} = await client.rpc('stride_usage_report',{days:Number(period.value)});
    if (current !== generation || sequence !== request) return;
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
