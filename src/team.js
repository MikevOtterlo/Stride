/* STRIDE Trainer, trainingsschema’s en wedstrijdkalender. */
window.createStrideTeam = function createTeam(A) {
  const {escape: esc, fmtDate, dayObj, today} = A;
  let user, api, coach, connected, roster = [], selected = '', athleteLogs = new Map(), period = 28, meets = [], schedules = [];
  let dashboardPage = 'plan', planScope = 'upcoming';
  let groupScope = 'all', athleteScope = 'all', preview = false, previewScope = 'today';
  let plan = null, planAthlete = '';
  let version = 0, session = 0, pending = false, writing = false, ready = false, error = '', notice = '';
  let month = today().slice(0, 7), day = '', edit = null, lastPanel, lastHtml, publication;

  let quoteDialog, quoteChecked = false, quoteLoading = false;

  async function checkAthleteQuote() {
    if (!user || A.trainerMode() || coach || quoteChecked || quoteLoading || document.visibilityState !== 'visible' || document.querySelector('dialog[open]')) return;
    const generation = session, db = api;
    quoteLoading = true;
    try {
      const result = await db.rpc('stride_athlete_quote_dec04', {acknowledge:false});
      if (generation !== session || result?.error || typeof result?.data !== 'boolean') return;
      if (!result.data) { quoteChecked = true; return; }
      if (coach || A.trainerMode() || document.visibilityState !== 'visible' || document.querySelector('dialog[open]')) return;

      const dialog = document.createElement('dialog');
      dialog.setAttribute('aria-labelledby', 'stride-quote-title');
      dialog.innerHTML = '<h2 id="stride-quote-title">Quote van de dag</h2><p>“Geloof in jezelf. Een aardappel heeft ook geen ogen en weet ook niet waar hij naartoe gaat.”</p><p role="status"></p><button class="primary" type="button">Begrepen</button>';
      const button = dialog.querySelector('button');
      button.onclick = async () => {
        button.disabled = true;
        try {
          const saved = await db.rpc('stride_athlete_quote_dec04', {acknowledge:true});
          if (generation !== session) return;
          if (saved?.error || saved?.data !== false) throw new Error();
          quoteChecked = true;
          dialog.close();
        } catch {
          dialog.querySelector('[role=status]').textContent = 'Bevestigen is niet gelukt. Probeer het opnieuw.';
          button.disabled = false;
        }
      };
      dialog.oncancel = event => { event.preventDefault(); button.click(); };
      dialog.onclose = () => {
        dialog.remove();
        if (quoteDialog === dialog) quoteDialog = null;
      };
      quoteDialog = dialog;
      document.body.append(dialog);
      dialog.showModal();
    } catch {
      // Retry when connectivity returns or the app becomes visible again.
    } finally {
      if (generation === session) quoteLoading = false;
    }
  }

  let scheduleDialog, queuedSchedule, checkingSchedule = false;

  function canShowSchedule() {
    return user && !coach && !A.trainerMode() && document.visibilityState === 'visible' &&
      !document.querySelector('dialog[open]');
  }

  async function checkScheduleNotice() {
    if (checkingSchedule || !canShowSchedule()) return;
    const generation = session;
    checkingSchedule = true;
    try {
      if (!queuedSchedule) {
        const result = await api.rpc('stride_claim_schedule_notice');
        if (generation !== session || !result?.data || result.error) return;
        queuedSchedule = result.data;
      }
      if (!canShowSchedule()) return;
      const schedule = queuedSchedule;
      const missing = A.remaining(schedule);
      const dialog = document.createElement('dialog');
      dialog.setAttribute('aria-labelledby','stride-new-schedule');
      dialog.innerHTML = `<h2 id="stride-new-schedule">${schedule.trainings?.some(t=>t.updateId)?'Gewijzigd schema':'Nieuw schema'} van je trainer</h2>
        <p><strong>${esc(schedule.title)}</strong></p>
        <p>${missing ? missing+' nieuwe of gewijzigde '+(missing === 1 ? 'training' : 'trainingen')+' voor jouw planning.' : 'Dit schema bevat geen nieuwe trainingen voor jouw variant.'}</p>
        <div class="row"><button type="button" class="primary" data-accept ${missing ? '' : 'disabled'}>Direct toevoegen aan planning</button>
        <button type="button" data-ignore>Negeren</button></div>`;
      dialog.querySelector('[data-ignore]').onclick = () => {if(generation===session)void api.rpc('stride_mark_schedule_receipt',{p_schedule:schedule.id,p_status:'ignored'}).then(()=>{});dialog.close()};
      dialog.querySelector('[data-accept]').onclick = () => {
        if (generation !== session) return;
        if (A.remaining(schedule) && !A.addSchedule(schedule)) return;
        void api.rpc('stride_mark_schedule_receipt',{p_schedule:schedule.id,p_status:'accepted'}).then(()=>{});dialog.close();
        A.go('plan');
      };
      dialog.onclose = () => {
        dialog.remove();
        if (scheduleDialog === dialog) scheduleDialog = null;
      };
      document.body.append(dialog);
      dialog.showModal();
      queuedSchedule = null;
      scheduleDialog = dialog;
    } catch {
      // Check again on the next foreground poll.
    } finally {
      if (generation === session) checkingSchedule = false;
    }
  }

  async function checkAthleteMessages() {
    if (!ready) return;
    await checkAthleteQuote();
    await checkScheduleNotice();
  }

  document.addEventListener('visibilitychange', () => { void checkAthleteMessages(); });
  document.addEventListener('close', () => { void checkAthleteMessages(); }, true);
  window.addEventListener('online', () => { void checkAthleteMessages(); });

  function data(result) {
    if (result.error) throw result.error;
    return result.data;
  }

  let favIds = new Set(), favTab = false;
  function showBadge(name) {
    let badge = document.getElementById('stride-membership');
    if (!name) { badge?.remove(); return; }
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'stride-membership';
      badge.className = 'tag';
      (document.querySelector('header') || document.body).prepend(badge);
    }
    badge.textContent = '★ Lid van '+name;
  }
  let athleteQuery = '';

  function accountChanged(next, client) {
    favIds.clear(); favTab = false; showBadge(null);
    athleteQuery = '';
    session++;
    scheduleDialog?.close();
    queuedSchedule = null;
    checkingSchedule = false;
    quoteDialog?.close();
    quoteChecked = quoteLoading = false;
    version++;
    user = next;
    api = client;
    coach = connected = null;
    ready = pending = writing = false;
    athleteLogs.clear();
    period = 28;
    groupScope = athleteScope = 'all';
    dashboardPage = 'plan';
    planScope = 'upcoming';
    preview = false;
    plan = null;
    planAthlete = '';
    roster = meets = schedules = [];
    selected = error = notice = '';
    publication = edit = null;
    month = today().slice(0, 7);
    day = '';
    draw(true);
    if (user) void refresh();
  }

  async function refresh() {
    if (!user || pending || writing) return;
    const id = ++version, db = api;
    pending = true;
    try {
      const profile = data(await db.from('stride_coaches').select('name,pairing_code,group_name,favorite_feedback').maybeSingle());
      if (id !== version) return;
      const favorites = await db.rpc('stride_fav_info');
      if (id !== version) return;
      favIds = new Set(favorites?.data?.ids || []);
      showBadge(!profile && favorites?.data?.badge);
      const roleChanged = !!coach !== !!profile;
      coach = profile;
      ready = true;
      if (coach) { quoteDialog?.close(); scheduleDialog?.close(); queuedSchedule = null; }
      else void checkAthleteMessages();
      if (!coach) {
        preview = false;
        plan = null;
        planAthlete = '';
      }
      if (roleChanged) A.roleChanged();
      const tab = A.tab();
      if (!coach && ['team','scheduleImport'].includes(tab)) {
        const name = data(await db.rpc('stride_linked_coach_name'));
        if (id !== version) return;
        if (name !== connected) schedules = [];
        connected = name;
      }
      if (A.trainerMode() && coach && tab === 'team') {
        const linked = data(await db.rpc('stride_team_roster'));
        if (id !== version) return;
        linked.sort((a,b) => Number(favIds.has(b.athlete_id))-Number(favIds.has(a.athlete_id)));
        roster = linked;
        selected = linked.some(row => row.athlete_id === selected) ? selected : linked[0]?.athlete_id || '';
        if (selected !== planAthlete) {
          plan = null;
          preview = false;
        }
        const athleteId = selected;
        const [own, personal] = await Promise.all([
          db.from('stride_coach_schedules').select('id,title,trainings').eq('coach_id', user.id).order('created_at', {ascending:false}),
          athleteId ? db.rpc('stride_athlete_plan', {p_athlete: athleteId}) : {data:null}
        ]);
        if (id !== version) return;
        planAthlete = athleteId;
        plan = personal.error ? null : personal.data;
        if (!plan && !personal.error) preview = false;
        schedules = data(own);
        if (preview) { error = ''; return; }
        const entries = [];
        for (let i = 0; i < linked.length; i += 6) {
          const batch = await Promise.all(linked.slice(i, i + 6).map(async row => {
            if (coach.favorite_feedback && !favIds.has(row.athlete_id)&&row.athlete_id!==selected) return [row.athlete_id, null];
            const result = await db.rpc('stride_team_feedback', {p_athlete: row.athlete_id});
            return [row.athlete_id, result.error ? null : result.data.map(item => item.training)];
          }));
          if (id !== version) return;
          entries.push(...batch);
        }
        athleteLogs = new Map(entries);
      }
      if (A.trainerMode() && coach && tab === 'race') {
        const rows = data(await db.rpc('stride_team_races'));
        if (id !== version) return;
        meets = rows.map(row => ({...row.meet, athleteName: row.athlete_name})).filter(A.validMeet);
      }
      if (tab === 'scheduleImport' && (A.trainerMode() ? coach : !coach)) {
        const rows = data(await db.from('stride_coach_schedules').select('id,title,trainings').order('created_at', {ascending:false}));
        if (id !== version) return;
        schedules = rows;
      }
      error = '';
    } catch {
      if (id === version) {
        plan = null;
        error = 'De teamgegevens konden niet worden bijgewerkt. Ververs om opnieuw te proberen.';
      }
    } finally {
      if (id === version) {
        pending = false;
        draw();
      }
    }
  }

  function status() {
    return `<p class="muted" role="status">${esc(error || notice || (pending ? 'Teamgegevens laden…' : ''))}</p>`;
  }

  function teamView() {
    if (!user) return A.trainerMode() ? `<h1>STRIDE Trainer</h1><div class="card">
      <h2>Je team op één plek</h2><p>Deel schema’s en bekijk de evaluaties en wedstrijden van je atleten.</p>
      <div class="row"><button class="primary" data-team-action="login">Inloggen</button><button data-team-action="register">Account maken</button></div>
      </div>` : `<h1>Mijn trainer</h1><div class="card"><h2>Samen trainen</h2><p>Log in en vul de code van je trainer in. Daarna kun je schema’s ontvangen en je evaluaties delen.</p><button class="primary" data-team-action="login">Inloggen</button></div>`;
    if (!ready) return `<h1>${A.trainerMode() ? 'STRIDE Trainer' : 'Mijn trainer'}</h1><div class="card">${status()}<button data-team-action="refresh">Verversen</button></div>`;
    if (coach && A.trainerMode()) return trainerView();
    if (coach) return `<h1>Mijn trainer</h1><div class="card">
      <p>Per ongeluk trainer geworden? Zet je trainersrol uit om zelf aan een trainer te koppelen.</p>
      <button data-team-action="disable-coach">Trainersrol uitzetten</button>${status()}
    </div>`;
    if (A.trainerMode()) return `<h1>Trainersaccount activeren</h1><div class="card">
      <p>Activeer deze rol als je atleten begeleidt.</p>
      ${connected ? '<p>Je bent al als atleet gekoppeld. Gebruik een apart account voor je rol als trainer.</p>' : `
      <form data-team-form="activate" class="stride-editor">
        <label>Je naam als trainer<input name="name" autocomplete="name" minlength="2" maxlength="80" required></label>
        <label class="team-consent"><input name="confirm" type="checkbox" required>Ik ben trainer en wil dit account als trainersaccount gebruiken.</label>
        <div><button class="primary" type="submit">Trainersaccount activeren</button></div>
      </form>`}
      ${status()}</div>`;
    return `<h1>Mijn trainer</h1><div class="card">${connected ? `
      <h2>${esc(connected)}</h2><p>Je trainer kan je gesynchroniseerde trainingsplanning, opgeslagen evaluaties en wedstrijden inzien.</p>
      <div class="row"><button class="primary" data-team-action="schedules">Schema importeren</button><button data-team-action="unlink">Koppeling verbreken</button></div>` : `
      <h2>Koppel je trainer</h2><p>Vraag je trainer om een koppelcode. Na koppeling ziet je trainer je gesynchroniseerde trainingsplanning, evaluaties en wedstrijden.</p>
      <form data-team-form="join" class="stride-editor">
        <label>Je naam voor de trainer<input name="name" autocomplete="name" minlength="2" maxlength="80" required></label>
        <label>Koppelcode<input name="code" autocapitalize="characters" spellcheck="false" maxlength="50" required></label>
        <div><button class="primary" type="submit">Trainer koppelen</button></div>
      </form>`}${status()}</div>`;
  }

  function schemaLabel(row) {
    if (row?.schema_variant === 'u20') return 'U18/U20';
    if (row?.schema_variant === 'general') return 'Senioren';
    return 'Nog niet gesynchroniseerd';
  }

  function matchesScope(date, scope) {
    if (scope === 'today') return date === today();
    if (scope === 'upcoming') return date >= today();
    return true;
  }

  function recent(id, scope) {
    const start = dayObj(today());
    start.setDate(start.getDate() - period + 1);
    const from = A.dateKey(start);
    return (athleteLogs.get(id) || []).filter(t => typeof t?.date === 'string' && (scope === 'recent' ? t.date >= from && t.date <= today() : matchesScope(t.date, scope)))
      .sort((a,b) => b.date.localeCompare(a.date) || (b.start || '').localeCompare(a.start || ''));
  }

  function filter(scope, active, label) {
    return `<div class="stride-training-filter row" role="group" aria-label="${esc(label)}">${[
      ['today','Vandaag'], ['upcoming','Vanaf vandaag'], ['all','Altijd']
    ].map(([value,text]) => `<button type="button" class="small" data-training-scope="${scope}" data-training-value="${value}" aria-pressed="${active === value}">${text}</button>`).join('')}</div>`;
  }

  function trainingList(trainings, scope, empty) {
    const visible = (trainings || []).filter(t => t && /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
      !isNaN(dayObj(t.date)) && matchesScope(t.date, scope))
      .sort((a,b) => a.date.localeCompare(b.date) || String(a.start || '').localeCompare(String(b.start || '')));
    if (!visible.length) return `<p>${esc(empty)}</p>`;
    return `<div class="stride-training-list">${visible.map(t => {
      if(!t.sets?.length && !t.completed && (t.variant||!/^U\s*(18|20)/im.test(t.notes||'')||planAthlete===selected&&plan?.includes(t)))t=A.saturdaySession(t,roster.find(a=>a.athlete_id===selected)?.schema_variant);
      const sets = Array.isArray(t.sets) ? t.sets.filter(Boolean) : [];
      const strength = Array.isArray(t.strength) ? t.strength.filter(Boolean) : [];
      return `<details class="team-feedback"><summary><strong>${esc(t.name)}</strong>
        <small>${esc(fmtDate(t.date, {day:'numeric', month:'long', year:'numeric'}))}${t.start ? ' · '+esc(t.start) : ''}${t.type ? ' · '+esc(t.type) : ''}${t.completed ? ' · Geëvalueerd' : ''}${t.schedule ? ' · '+esc(t.schedule) : ''}</small>
        </summary>${t.notes ? `<p class="team-notes">${esc(t.notes)}</p>` : ''}
        ${sets.length || strength.length ? `<ul>${sets.map(s => `<li>${esc(A.setName(s))}${s.pace ? ' · '+esc(s.pace) : ''}${s.rest ? ' · Pauze: '+esc(s.rest) : ''}</li>`).join('')}
        ${strength.map(s => `<li>${esc(s.name)}${s.sets ? ' · '+esc(s.sets) : ''}${s.notes ? ' · '+esc(s.notes) : ''}</li>`).join('')}</ul>` : ''}
      </details>`;
    }).join('')}</div>`;
  }

  function ownPlanning() {
    const trainings = schedules.flatMap(s => Array.isArray(s.trainings)
      ? s.trainings.filter(Boolean).map(t => ({...t,schedule:s.title})) : []);
    return `<section class="card" id="stride-group-training"><h2>Gezamenlijke trainingsplanning</h2>
      ${filter('group', groupScope, 'Gezamenlijke trainingen')}
      ${trainingList(trainings, groupScope, pending ? 'Planning laden…' :
        groupScope === 'today' ? 'Vandaag staan er geen trainingen in je gepubliceerde schema’s.' : groupScope === 'upcoming' ? 'Vanaf vandaag staan er geen trainingen in je gepubliceerde schema’s.' : 'Je hebt nog geen trainingen gepubliceerd.')}
    </section>`;
  }

  function personalPlanning(scope) {
    if (!Array.isArray(plan) || planAthlete !== selected) return `<p role="status">${pending ? 'Planning laden…' : 'Planning niet beschikbaar. Ververs om opnieuw te proberen.'}</p>`;
    return trainingList(plan.filter(A.isScheduled), scope, scope === 'today'
      ? 'Vandaag staan er geen trainingen in deze planning.' : scope === 'upcoming' ? 'Vanaf vandaag staan er geen trainingen in deze planning.' : 'Deze atleet heeft nog geen trainingen gesynchroniseerd.');
  }

  function athletePreview() {
    const name = roster.find(row => row.athlete_id === selected)?.athlete_name;
    return `<div class="hero" id="stride-athlete-preview" tabindex="-1"><div><div class="eyebrow">Atleetperspectief · alleen-lezen</div>
      <h1>${esc(name)}</h1></div><button data-team-action="back-to-trainer">← Terug naar trainer</button></div>
      <section class="card"><h2>Planning</h2>${filter('preview', previewScope, 'Planning in atleetperspectief')}
      ${personalPlanning(previewScope)}
      ${!pending && !plan ? '<button data-team-action="refresh">Verversen</button>' : ''}</section>`;
  }

  function groupDashboard() {
    const feed=roster.filter(x=>!(coach.favorite_feedback||favTab)||favIds.has(x.athlete_id)).flatMap(x=>recent(x.athlete_id,'recent').map(t=>({x,t}))).sort((a,b)=>b.t.date.localeCompare(a.t.date))
    const members = roster.filter(row => favIds.has(row.athlete_id));
    const evaluations = members.flatMap(row => recent(row.athlete_id,'recent'));
    return `<div class="card"><div class="row"><button data-fav-tab="all" aria-pressed="${!favTab}">Alle atleten</button><button data-fav-tab="favorites" aria-pressed="${favTab}">★ ${esc(coach.group_name || 'Favorieten')}</button></div>
      ${!coach.group_name ? '<button data-name-favorites>Geef je favorietengroep een naam</button>' : ''}
      <label>Feedback ontvangen van<select id="stride-feedback-scope"><option value="all">Alle atleten</option><option value="favorites" ${coach.favorite_feedback?'selected':''}>Alleen favorieten</option></select></label><small>Het filter geldt voor het groepsoverzicht. Per atleet kun je alle evaluaties openen.</small>
      ${favTab ? `<h2>${esc(coach.group_name || 'Favorieten')}</h2><p><strong>${members.length}</strong> favorieten · <strong>${evaluations.length}</strong> beschikbare evaluaties in de afgelopen ${period} dagen</p>` : ''}
      <div class="row between"><h2>Groepsoverzicht</h2>
      <label>Periode evaluaties<select id="stride-dashboard-period">${[7,28,90].map(n => `<option value="${n}" ${n===period?'selected':''}>Afgelopen ${n} dagen</option>`).join('')}</select></label></div>
      <details class="feed23"><summary>Recente evaluaties · ${feed.length}</summary>${feed.map(({x,t})=>`<button data-review23="${esc(x.athlete_id)}" data-session23="${esc(t.id)}"><strong>${esc(x.athlete_name)}</strong> · ${esc(fmtDate(t.date,{day:'numeric',month:'short'}))}<br>${esc(t.name)} · ${esc(t.log?.outcome||'Afgerond')} · ${esc(t.log?.feeling)}</button>`).join('')||'Geen evaluaties in deze periode.'}</details>
      <details><summary>Atleten vergelijken · evaluaties in ${period} dagen</summary>${roster.filter(x=>(!favTab||favIds.has(x.athlete_id))&&athleteLogs.get(x.athlete_id)).map(x=>{const n=recent(x.athlete_id,'recent').length;return `<div class="bar23"><span>${esc(x.athlete_name)}</span><progress value="${n}" max="${Math.max(period,n)}"></progress>${n}</div>`}).join('')}</details><label>Zoek op naam<input type="search" id="stride-athlete-search" value="${esc(athleteQuery)}" placeholder="Voor- of achternaam"></label>
      <div id="stride-athlete-results">${athleteResults()}</div></div>`;
  }

  function athleteResults() {
    const normalize = value => String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = normalize(athleteQuery).trim().split(/\s+/);
    const matches = roster.filter(row => (!favTab || favIds.has(row.athlete_id)) && words.every(word => normalize(row.athlete_name).includes(word)));
    if (!matches.length) return '<p role="status">Geen atleten gevonden.</p>';
    return `<ul class="team-list">${matches.map(row => {
        const logs = recent(row.athlete_id, 'recent'), last = logs[0];
        const description = coach.favorite_feedback && !favIds.has(row.athlete_id) ? 'Feedback uitgefilterd' : !athleteLogs.get(row.athlete_id) ? (pending ? 'Laden…' : 'Gegevens niet beschikbaar') :
          last ? logs.length+' geëvalueerd · '+fmtDate(last.date,{day:'numeric', month:'short'})+' · '+last.name+(last.log?.feeling?' · '+last.log.feeling:'') : 'Geen evaluaties in deze periode';
        return `<li class="row between"><div><strong>${esc(row.athlete_name)}</strong> <span class="tag">${schemaLabel(row)}</span><small>${esc(description)}</small></div>
          <button data-favorite="${esc(row.athlete_id)}" aria-pressed="${favIds.has(row.athlete_id)}">${favIds.has(row.athlete_id) ? "★ Favoriet" : "☆ Favoriet maken"}</button><button data-dashboard-athlete="${esc(row.athlete_id)}" aria-label="Dashboard van ${esc(row.athlete_name)}">Bekijk dashboard</button></li>`;
      }).join('')}</ul>`;
  }

  function trainerView() {
    return `<div class="row between"><h1>Mijn atleten</h1><button data-team-action="refresh">Verversen</button></div>
      <details class="card fold" ${roster.length?'':'open'}><summary>Atleten uitnodigen · Koppelcode</summary><p>Laat je atleten deze code invullen bij Mijn trainer.</p>
      <label for="stride-code">Jouw code</label>
      <input id="stride-code" class="team-code" readonly value="${esc(coach.pairing_code.match(/.{1,8}/g).join('-'))}">
      <button data-team-action="copy">Kopieer code</button></details>${status()}
      ${groupDashboard()}
      ${ownPlanning()}
      <div class="card" id="stride-athlete-dashboard" tabindex="-1"><h2>${selected ? 'Dashboard van '+esc(roster.find(row => row.athlete_id===selected)?.athlete_name || '') : 'Trainingsevaluaties'}</h2>${roster.length ? `
        <div class="row between"><label>Atleet<select id="stride-feedback-athlete">${roster.map(row => `
          <option value="${esc(row.athlete_id)}" ${row.athlete_id === selected ? 'selected' : ''}>${esc(row.athlete_name)}</option>`).join('')}</select></label>
          <button data-team-action="remove">Koppeling verbreken</button></div>
        <p>Schema <strong>${schemaLabel(roster.find(row => row.athlete_id === selected))}</strong></p>
        <button data-team-action="preview">Bekijk als atleet</button>
        <div class="athlete-sections" role="tablist" aria-label="Atletendashboard">
          ${['plan','logs'].map((key,i)=>`<button type="button" id="ath-section-${key}" role="tab" data-ath-section="${key}" aria-controls="ath-panel-${key}" aria-selected="${dashboardPage===key}" tabindex="${dashboardPage===key?0:-1}">${i?'Trainingsevaluaties':'Trainingsplanning'}</button>`).join('')}
        </div>
        <section id="ath-panel-plan" role="tabpanel" aria-labelledby="ath-section-plan" tabindex="0" ${dashboardPage==='plan'?'':'hidden'}>
          ${dashboardPage==='plan'?filter('athlete',planScope,'Periode trainingsplanning')+personalPlanning(planScope):''}
        </section>
        <section id="ath-panel-logs" role="tabpanel" aria-labelledby="ath-section-logs" tabindex="0" ${dashboardPage==='logs'?'':'hidden'}>
          ${dashboardPage==='logs'?filter('athlete',athleteScope,'Periode trainingsevaluaties')+'<div id="stride-feedback-list">'+feedbackMarkup()+'</div>':''}
        </section>` : `<p>${pending ? 'Atleten laden…' : 'Er zijn nog geen atleten gekoppeld.'}</p>`}</div>`;
  }

  function feedbackMarkup() {
    
    if (!athleteLogs.get(selected)) return pending ? '<p>Evaluaties laden…</p>' : '<p>Gegevens niet beschikbaar. Ververs om opnieuw te proberen.</p>';
    const feedback = recent(selected, athleteScope);
    return feedback.length ? `<p><strong>${feedback.length}</strong> ${feedback.length === 1 ? "geëvalueerde training" : "geëvalueerde trainingen"}${athleteScope === 'today' ? ' vandaag' : ''}</p>` + feedback.map(training => {
      const log = training.log || {};
      const date = typeof training.date === 'string' && !isNaN(dayObj(training.date)) ?
        fmtDate(training.date, {day:'numeric', month:'long', year:'numeric'}) : '';
      const times = Array.isArray(log.times) ? log.times : [];
      const sets = Array.isArray(training.sets) ? training.sets : [];
      const strength = Array.isArray(training.strength) ? training.strength : [];
      const weights = Array.isArray(training.weights) ? training.weights : [];
      const run = sets.map((set, i) => {
        const measure = Number(set?.distance) > 0 ? set.kind === 'minutes' ? A.setName({...set,label:'Minutenlopen',reps:1}) : set.distance+' m' : '';
        const heading = [set?.label, measure && (set.reps ? set.reps+' × '+measure : measure)].filter(Boolean).join(' · ') || 'Serie '+(i+1);
        const values = Array.isArray(times[i]) ? times[i].map((time, j) => time ? `<li>Herhaling ${j+1}${measure ? ' · '+esc(measure) : ''}: ${esc(A.showTime(time))}</li>` : '').join('') : '';
        const target = log.targets?.[i];
        return values || target || measure ? `<li><strong>${esc(heading)}</strong>
          ${target ? `<div>Streeftijd ${log.estimatedTargets?.[i]?'≈ ':''}${esc(A.showTime(target))}</div>` : ''}${values ? `<ul>${values}</ul>` : ''}</li>` : '';
      }).join('');
      const lifting = weights.map(row => {
        const load = row.mode === 'kg' ? row.kg+' kg' : row.mode === 'assist' ? row.kg+' kg ondersteuning' : row.mode === 'band' ? 'Elastiek / overig' : 'Lichaamsgewicht';
        return `<li><strong>${esc(row.exercise)}</strong> · ${esc(row.sets)} × ${esc(row.reps)} · ${esc(load)}${row.note ? ` <div>${esc(row.note)}</div>` : ''}</li>`;
      }).join('') + strength.map((item, i) => log.strength?.[i] ? `<li><strong>${esc(item?.name)}</strong> · ${esc(log.strength[i])}</li>` : '').join('');
      return `<details class="team-feedback" data-feedback-id="${esc(training.id)}">
        <summary>${esc(training.name)} · ${esc(date)}${training.start ? ' · '+esc(training.start) : ''} · ${esc(log.outcome||'Afgerond')} · ${esc(log.feeling)}</summary>
        <button data-reply23="${esc(training.id)}">Reageren</button>${log.comment ? `<p class="team-notes">${esc(log.comment)}</p>` : ''}
        ${run ? `<h3>Afstanden en tijden</h3><ul>${run}</ul>` : ''}
        ${lifting ? `<h3>Kracht</h3><ul>${lifting}</ul>` : ''}
        ${!run && !lifting && !log.comment ? '<p>De atleet heeft het trainingsgevoel ingevuld.</p>' : ''}
      </details>`;
    }).join('') : `<p>${pending ? 'Evaluaties laden…' : 'Geen trainingsevaluaties in deze periode.'}</p>`;
  }

  function scheduleView() {
    if (coach && !A.trainerMode()) return '';
    const title = coach ? 'Gepubliceerde schema’s' : 'Schema’s van je trainer';
    if (!user) return `<div class="card"><h2>${title}</h2><p>Koppel je trainer om schema’s te ontvangen.</p><button data-team-action="login">Inloggen</button></div>`;
    return `<div class="card"><div class="row between"><h2>${title}</h2><button data-team-action="refresh">Verversen</button></div>${status()}
      ${schedules.length ? `<ul class="team-list">${schedules.map(schedule => {
        const list = Array.isArray(schedule.trainings) ? schedule.trainings : [];
        const visible = coach ? list : A.previewSchedule(list);
        const dates = visible.map(t => t?.date).filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(dayObj(date))).sort();
        const format = date => fmtDate(date, {day:'numeric',month:'short',year:'numeric'});
        const span = dates.length ? ' · '+format(dates[0])+(dates.at(-1)!==dates[0]?' t/m '+format(dates.at(-1)):'') : '';
        const total = visible.length;
        const missing = coach ? 0 : A.remaining(schedule);
        return `<li class="row between"><div><strong>${esc(schedule.title)}</strong><small>${total} ${total===1?'training':'trainingen'}${esc(span)}</small></div>
          ${coach ? `<button data-receipt23="${esc(schedule.id)}">Ontvangst</button><button data-edit23="${esc(schedule.id)}">Wijzigen</button>` : missing ? `<button class="primary" data-team-import="${esc(schedule.id)}">${missing === total ? 'Zet in mijn planning' : 'Voeg ontbrekende trainingen toe'}</button>` : total ? '<span class="tag">Staat in je planning</span>' : '<span class="tag">Geen trainingen in deze variant</span>'}</li>`;
      }).join('')}</ul>` : pending ? '' : `<p>${coach ? 'Je hebt nog geen schema gepubliceerd.' : connected ? 'Je trainer heeft nog geen schema gepubliceerd.' : 'Koppel je trainer om gedeelde schema’s te zien.'}</p>
        ${!coach && !connected ? '<button data-team-action="link">Naar Mijn trainer</button>' : ''}`}
    </div>`;
  }

  function racesView() {
    const trainer = A.trainerMode();
    const [year, number] = month.split('-').map(Number);
    const base = dayObj(month + '-01');
    const title = base.toLocaleDateString('nl-NL', {month:'long',year:'numeric'});
    const events = (trainer ? meets : A.calendarRaces()).filter(meet => meet.date.startsWith(month))
      .sort((a,b) => a.date.localeCompare(b.date) || (a.time||'99:99').localeCompare(b.time||'99:99') || a.name.localeCompare(b.name));
    const totals = new Map();
    for (const meet of events) totals.set(meet.date, (totals.get(meet.date) || 0) + 1);
    const list = day ? events.filter(meet => meet.date === day) : events;
    return `<div class="row between"><h1>Wedstrijdkalender</h1>${trainer ?
      '<button data-team-action="refresh">Verversen</button>' : '<button class="primary" data-team-action="new-meet">＋ Wedstrijd</button>'}</div>
      ${trainer && (pending || error) ? status() : ''}
      ${edit && !trainer ? meetForm(edit) : ''}
      <div class="card"><div class="meet-controls">
        <button data-team-month="-1" aria-label="Vorige maand">‹</button><h2>${esc(title)}</h2><button data-team-month="1" aria-label="Volgende maand">›</button>
      </div><div class="meet-grid">${['ma','di','wo','do','vr','za','zo'].map(d => `<span class="meet-weekday">${d}</span>`).join('')}
        ${'<span></span>'.repeat((base.getDay()+6)%7)}
        ${Array.from({length:new Date(year,number,0).getDate()}, (_,i) => {
          const date = month+'-'+String(i+1).padStart(2,'0');
          const total = totals.get(date) || 0;
          return `<button class="meet-day ${total?'has-meet':''}" data-team-day="${date}" aria-pressed="${day===date}" aria-label="${esc(fmtDate(date)+(total?', '+total+' in agenda':''))}">${i+1}${total?`<small>${total}</small>`:''}</button>`;
        }).join('')}</div>
        <button data-team-action="this-month">Deze maand</button></div>
      <div class="card"><div class="row between"><h2>${day ? esc(fmtDate(day)) : 'Wedstrijden in '+esc(title)}</h2>
      ${day ? '<button data-team-action="all-days">Hele maand</button>' : ''}</div>
      ${list.length ? `<ul class="team-list">${list.map(meet => `<li class="row between"><div><strong>${esc(meet.name)}</strong>
        <small>${esc(fmtDate(meet.date))}${meet.time?' · '+esc(meet.time):''}${meet.place?' · '+esc(meet.place):''}</small>
        <div>${trainer?esc(meet.athleteName)+' · ':''}${esc(meet.event)}</div></div>
        ${trainer?'':`<button data-team-meet="${esc(meet.id)}">Bewerken</button>`}</li>`).join('')}</ul>` :
        `<p>${trainer && pending ? 'Wedstrijden laden…' : 'Geen wedstrijden in deze periode.'}</p>`}</div>`;
  }

  function meetForm(meet) {
    return `<div class="card"><h2>${meet.id?'Wedstrijd bewerken':'Wedstrijd toevoegen'}</h2>
      <form data-team-form="meet" class="stride-editor"><label>Wedstrijd<input name="name" value="${esc(meet.name)}" maxlength="120" required></label>
      <div class="grid"><label>Datum<input name="date" type="date" value="${esc(meet.date)}" required></label><label>Starttijd (optioneel)<input name="time" type="time" value="${esc(meet.time)}"></label></div>
      <div class="grid"><label>Onderdeel<input name="event" value="${esc(meet.event)}" maxlength="120" placeholder="Bijv. 400 m" required></label><label>Plaats (optioneel)<input name="place" value="${esc(meet.place)}" maxlength="120"></label></div>
      <div class="row"><button class="primary" type="submit">Opslaan</button><button type="button" data-team-action="cancel">Annuleren</button>
      ${meet.id&&!meet.fromPlanning?'<button type="button" data-team-action="delete">Verwijderen</button>':''}</div></form></div>`;
  }

  function draw(force = false) {
    const panel = document.querySelector('#stride-team-panel');
    if (!panel) return;
    const tab = A.tab();
    if (!force && panel.contains(document.activeElement) &&
        document.activeElement.matches('input:not([readonly]), textarea')) {
      const list = panel.querySelector('#stride-feedback-list');
      if (list) {
        const markup = feedbackMarkup();
        if (list.innerHTML !== markup) list.innerHTML = markup;
      }
      return;
    }
    const focused = panel.contains(document.activeElement) ? document.activeElement.id : '';
    const html = preview && coach && tab === 'team' ? athletePreview() : A.trainerMode() && !coach || tab === 'team' ? teamView() : tab === 'race' ? racesView() : scheduleView();
    if (!force && panel === lastPanel && html === lastHtml) return;
    const open = new Set([...panel.querySelectorAll('details[open]')].map(item => item.dataset.feedbackId));
    panel.innerHTML = html;
    if (focused) document.getElementById(focused)?.focus({preventScroll:true});
    lastPanel = panel;
    lastHtml = html;
    for (const item of panel.querySelectorAll('details[data-feedback-id]')) item.open = open.has(item.dataset.feedbackId);
  }

  async function write(action, success, update) {
    if (writing) return false;
    const id = session;
    version++;
    writing = true;
    pending = false;
    error = notice = '';
    const button = document.activeElement?.closest('button');
    if (button) button.disabled = true;
    try {
      data(await action());
      if (id !== session) return false;
      notice = success;
      update?.();
      return true;
    } catch (failure) {window.strideIncident?.('team');
      if (id === session) {
        const reasons = ['Deze koppelcode is ongeldig.', 'Verbreek eerst je bestaande koppeling.', 'Dit account is ingesteld voor een trainer.', 'Dit atletenaccount is al gekoppeld aan een trainer.', 'Je trainersrol heeft gekoppelde atleten of gepubliceerde schema’s.'];
        error = reasons.includes(failure.message) ? failure.message : 'Wijziging niet opgeslagen. Probeer opnieuw.';
        const status = document.querySelector('#stride-team-panel [role="status"]');
        if (status) status.textContent = error;
      }
      return false;
    } finally {
      if (id === session) {
        writing = false;
        if (button) button.disabled = false;
        if (!error) { draw(true); void refresh(); }
      }
    }
  }

  async function publish(title, trainings) {
    if (!coach || writing) return 'Je trainersaccount is nog niet klaar om te publiceren.';
    const choice=document.querySelector('#target23')?.value||'all';
    const targets=choice==='all'?null:choice==='fav'?[...favIds]:[...document.querySelectorAll('[data-choose23]:checked')].map(x=>x.value)
    if(targets&&!targets.length)return 'Kies minimaal één atleet.';
    const signature = JSON.stringify([title, trainings,targets]);
    if (publication?.signature !== signature) publication = {signature,id:A.uid()};
    const id = publication.id, db = api;
    const done = await write(async () => {
      const result = await db.from('stride_coach_schedules').insert({id,title,trainings,target_athletes:targets});
      if (result.error?.code !== '23505') return result;
      const previous = await db.from('stride_coach_schedules').select('id').eq('id',id).maybeSingle();
      return previous.data?.id === id ? previous : result;
    }, 'Schema gepubliceerd voor je gekoppelde atleten.');
    if (done) publication = null;
    return done ? '' : error || 'Publiceren is niet gelukt.';
  }

  document.addEventListener('submit', event => {
    const form = event.target, type = form.dataset.teamForm;
    if (!type) return;
    event.preventDefault();
    const fields = new FormData(form);
    const name = String(fields.get('name')).trim();
    if (type === 'meet' && edit && !A.trainerMode()) {
      const meet = {id:edit.id||A.uid(),name,date:fields.get('date'),time:fields.get('time'),event:fields.get('event').trim(),place:fields.get('place').trim()};
      if (!A.validMeet(meet)) { alert('Vul een geldige datum, wedstrijdnaam en onderdeel in.'); return; }
      if (!A.saveRaces(A.races().filter(race => race.id !== meet.id).concat(meet),meet)) return;
      month = meet.date.slice(0,7);
      day = '';
      edit = null;
      draw(true);
      return;
    }
    if (!user || !ready || name.length < 2) return;
    if (type === 'activate' && A.trainerMode() && !coach) {
      void write(() => api.rpc('stride_enable_coach',{p_name:name,p_confirm:fields.get('confirm')==='on'}), 'Trainersaccount geactiveerd.', () => {ready = false;});
    }
    if (type === 'join' && !A.trainerMode() && !coach) {
      void write(() => api.rpc('stride_join_coach',{p_name:name,p_code:fields.get('code')}), 'Trainer gekoppeld.', () => {ready = false;});
    }
  });

  document.addEventListener('input', event => {
    if (event.target.id !== 'stride-athlete-search') return;
    athleteQuery = event.target.value;
    document.getElementById('stride-athlete-results').innerHTML = athleteResults();
  });

  document.addEventListener('change', event => {
    if(event.target.id==='stride-feedback-scope') {
      void write(()=>api.rpc('stride_fav_set',{p_value:event.target.value==='favorites'}),'Feedbackvoorkeur opgeslagen.');
      return;
    }
    if (event.target.id === 'stride-dashboard-period') {
      period = Number(event.target.value);
      draw(true);
      document.querySelector('#stride-dashboard-period')?.focus();
      return;
    }
    if (event.target.id !== 'stride-feedback-athlete') return;
    selectAthlete(event.target.value);
    document.querySelector("#stride-feedback-athlete")?.focus();
  });

  function switchDashboard(page) {
    if (!['plan','logs'].includes(page)) return;
    if (dashboardPage !== page) {
      dashboardPage = page;
      draw(true);
    }
    document.getElementById('ath-section-'+page)?.focus({preventScroll:true});
  }
  document.addEventListener('keydown', event => {
    const current = event.target.closest('[data-ath-section]')?.dataset.athSection;
    if (!current || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    switchDashboard(event.key==='Home'?'plan':event.key==='End'?'logs':current==='plan'?'logs':'plan');
  });

  function selectAthlete(id) {
    if (!roster.some(row => row.athlete_id === id)) return;
    if (selected !== id) {
      selected = id;
      plan = null;
      pending = false;
      version++;
      void refresh();
    }
    draw(true);
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    if(target.dataset.review23){
      athleteScope='all';dashboardPage='logs';selectAthlete(target.dataset.review23)
      const row=[...document.querySelectorAll('[data-feedback-id]')].find(x=>x.dataset.feedbackId===target.dataset.session23)
      if(row){row.open=true;row.querySelector('summary').focus()}
      return
    }
    if (target.dataset.athSection) {
      switchDashboard(target.dataset.athSection);
      return;
    }
    const scope = target.dataset.trainingScope;
    const value = target.dataset.trainingValue;
    if (scope && ['today','upcoming','all'].includes(value)) {
      if (scope === 'group') groupScope = value;
      if (scope === 'athlete') {
        if (dashboardPage === 'plan') planScope = value;
        else athleteScope = value;
      }
      if (scope === 'preview') previewScope = value;
      draw(true);
      document.querySelector(`[data-training-scope="${scope}"][data-training-value="${value}"]`)?.focus();
      return;
    }
    if (target.dataset.favTab) { favTab = target.dataset.favTab==='favorites'; athleteQuery=''; draw(true); return; }
    if (target.hasAttribute('data-name-favorites') || target.dataset.favorite) {
      const athlete = target.dataset.favorite;
      const name = coach.group_name || prompt('Hoe wil je jouw favorietengroep noemen?')?.trim();
      if (!name || name.length>60) { if(name) alert('Gebruik maximaal 60 tekens.'); return; }
      void write(async () => {
        if (!coach.group_name) data(await api.rpc('stride_fav_set',{p_name:name}));
        return athlete ? api.rpc('stride_fav_set',{p_at:athlete,p_value:!favIds.has(athlete)}) : {data:null};
      }, 'Favorietengroep bijgewerkt.');
      return;
    }
    if (target.dataset.dashboardAthlete) {
      selectAthlete(target.dataset.dashboardAthlete);
      document.querySelector('#stride-athlete-dashboard')?.focus();
      return;
    }
    const {teamAction:action,teamMonth,teamDay,teamImport,teamMeet} = target.dataset;
    if (teamImport && !A.trainerMode()) {
      const schedule = schedules.find(row => row.id === teamImport);
      if (schedule) {
        const count = A.addSchedule(schedule);
        if (count) notice = count+(count===1?' training staat in je planning.':' trainingen staan in je planning.');
        draw(true);
      }
    }
    if (teamMonth || teamDay) {
      if (teamMonth) {
        const date = dayObj(month+'-01');
        date.setMonth(date.getMonth()+Number(teamMonth));
        month = A.dateKey(date).slice(0,7);
        day = '';
      } else day = day === teamDay ? '' : teamDay;
      draw(true);
      document.querySelector(teamMonth ? `[data-team-month="${teamMonth}"]` : `[data-team-day="${teamDay}"]`)?.focus();
    }
    if (teamMeet && !A.trainerMode()) {
      edit = A.calendarRaces().find(meet => meet.id === teamMeet);
      if (edit?.missingEvent) edit = {...edit,event:''};
      draw(true);
      document.querySelector('[data-team-form="meet"] [name="name"]')?.focus();
    }
    if (!action) return;
    if (action === 'preview' && coach && roster.some(row => row.athlete_id === selected)) {
      preview = true;
      previewScope = 'today';
      version++;
      pending = false;
      plan = null;
      void refresh();
      draw(true);
      document.querySelector('#stride-athlete-preview')?.focus();
    }
    if (action === 'back-to-trainer') {
      preview = false;
      draw(true);
      document.querySelector('[data-team-action="preview"]')?.focus();
      if (!pending) void refresh();
    }
    if (action === 'login' || action === 'register') A.openAccount(action);
    if (action === 'refresh') { notice = ''; void refresh(); draw(true); }
    if (action === 'link') A.go('team');
    if (action === 'schedules') A.go('scheduleImport');
    if (action === 'copy') {
      const code = document.querySelector('#stride-code');
      code.select();
      void navigator.clipboard?.writeText(code.value).then(() => {notice='Koppelcode gekopieerd.';draw(true);}).catch(() => {});
    }
    if (action === 'disable-coach' && coach && !A.trainerMode() &&
        confirm('Trainersrol uitzetten? Je persoonlijke gegevens blijven bewaard.')) {
      void write(() => api.rpc('stride_disable_coach'), 'Trainersrol uitgezet.', () => { ready = false; });
    }
    if (action === 'unlink' && user && confirm('Je koppeling verbreken? Je trainer verliest toegang tot je trainingsplanning, wedstrijden en trainingsevaluaties.')) {
      void write(() => api.from('stride_coach_links').delete().eq('athlete_id',user.id),'Koppeling verbroken.',() => {
        connected = null;
        schedules = [];
        ready = false;
      });
    }
    if (action === 'remove' && selected && confirm('De koppeling met deze atleet verbreken?')) {
      void write(() => api.from('stride_coach_links').delete().eq('athlete_id',selected),'Koppeling verbroken.',() => {
        roster = roster.filter(row => row.athlete_id!==selected);
        athleteLogs.delete(selected);
        plan = null;
        planAthlete = '';
        selected = roster[0]?.athlete_id || '';
        meets = [];
      });
    }
    if (action === 'new-meet') {
      edit = {date:day||(month===today().slice(0,7)?today():month+'-01')};
      draw(true);
      document.querySelector('[data-team-form="meet"] [name="name"]')?.focus();
    }
    if (action === 'cancel' || (action === 'delete' && edit?.id && confirm('Deze wedstrijd verwijderen?'))) {
      if (action==='delete' && !A.saveRaces(A.races().filter(meet => meet.id!==edit.id))) return;
      edit = null;
      draw(true);
    }
    if (action === 'this-month' || action === 'all-days') {
      if (action === 'this-month') month = today().slice(0,7);
      day = '';
      draw(true);
    }
  });

  function onTab() {
    preview = false;
    plan = null;
    planAthlete = '';
    version++;
    pending = false;
    draw(true);
    if (['team','scheduleImport','race'].includes(A.tab())) void refresh();
  }
  setInterval(() => {
    if (!['team','scheduleImport','race'].includes(A.tab())) void checkAthleteMessages();
    if (document.visibilityState==='visible' && ['team','scheduleImport','race'].includes(A.tab())) void refresh();
  },20000);
  window.addEventListener('online', () => void refresh());
  window.addEventListener('focus', () => {if (['team','scheduleImport','race'].includes(A.tab())) void refresh();});
  function audience(){return `<label>Ontvangers<select id="target23"><option value="all">Alle gekoppelde atleten</option><option value="fav">Alleen favorieten</option><option value="some">Zelf selecteren</option></select></label><div id="choose23" hidden></div>`}
  document.addEventListener('change',async e=>{
    if(e.target.id!=='target23')return
    const box=document.querySelector('#choose23');box.hidden=e.target.value!=='some'
    if(box.hidden)return
    box.textContent='Atleten ophalen…'
    const result=await api.rpc('stride_team_roster')
    box.innerHTML=result?.data?.map(x=>`<label><input type="checkbox" data-choose23 value="${esc(x.athlete_id)}"> ${esc(x.athlete_name)}</label>`).join('')||'Geen atleten beschikbaar.'
  })
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-receipt23],[data-edit23],[data-reply23]')
    if(!button||!coach)return
    const token=session
    if(button.dataset.reply23){
      const message=prompt('Reactie voor deze atleet (vervangt je vorige reactie)')?.trim()
      if(!message)return
      if(message.length>1200)return alert('Gebruik maximaal 1200 tekens.')
      return write(()=>api.rpc('stride_actions23',{op:'reply',payload:{athlete:selected,training:button.dataset.reply23,message}}),'Reactie opgeslagen in het logboek van de atleet.')
    }
    const s=schedules.find(x=>x.id===(button.dataset.receipt23||button.dataset.edit23))
    if(!s)return
    const d=document.createElement('dialog')
    d.innerHTML='<form method="dialog"><button>Sluiten</button></form>'
    d.onclose=()=>d.remove(); document.body.append(d);d.showModal()
    if(button.dataset.receipt23){
      const r=await api.rpc('stride_schedule_receipts',{p_schedule:s.id})
      if(token!==session)return d.close()
      const labels={accepted:'Toegevoegd',ignored:'Genegeerd',unseen:'Nog niet gezien',viewed:'Bekeken'}
      d.insertAdjacentHTML('beforeend','<h2>Ontvangst per atleet</h2>'+ (r.data?.map(x=>`<p>${esc(x.name)} · ${esc(labels[x.status])}</p>`).join('')||(r.error?'Ophalen mislukt':'Geen ontvangers')))
    }else{
      d.insertAdjacentHTML('beforeend',`<h2>Schema wijzigen</h2><form id="edit23"><label>Training<select name="idx">${s.trainings.map((t,i)=>`<option value="${i}">${esc(t.date)} · ${esc(t.name)}</option>`).join('')}</select></label><label>Naam<input name="title" maxlength="100" required></label><label>Datum<input name="day" type="date" required></label><label>Starttijd<input name="time" type="time" required></label><label>Instructies<textarea name="instructions" maxlength="4000"></textarea></label><p>Atleten kiezen zelf of ze de wijziging overnemen. Resultaten blijven bewaard.</p><button class="primary">Wijziging publiceren</button></form>`)
      const form=d.querySelector('#edit23'),f=form.elements
      const fill=()=>{const t=s.trainings[f.idx.value];f.title.value=t.name;f.day.value=t.date;f.time.value=t.start||'';f.instructions.value=t.notes||''}
      f.idx.onchange=fill;fill()
      form.onsubmit=async ev=>{ev.preventDefault();if(token!==session)return d.close()
        const payload={id:s.id,index:+f.idx.value,before:s.trainings[f.idx.value],name:f.title.value.trim(),date:f.day.value,start:f.time.value,notes:f.instructions.value}
        if(await write(()=>api.rpc('stride_actions23',{op:'edit',payload}),'Schema bijgewerkt.'))d.close()
        else alert('Opslaan mislukt. Ververs en probeer opnieuw.')
      }
    }
  })
  return {audience,accountChanged,draw,onTab,publish,isCoach:() => !!coach};
};
