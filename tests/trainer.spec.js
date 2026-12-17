const {test, expect} = require('@playwright/test');

function mockBackend() {
  const profiles = new Map(), links = new Map(), schedules = [], snapshots = new Map();
  return (key, table, action, body) => {
    if (!key) return {data:null};
    const pair = links.get(key);
    if (action === 'read') {
      if (table === 'stride_user_data') return {data:snapshots.get(key) || null};
      if (table === 'stride_coaches') return {data:profiles.get(key) || null};
      if (table === 'stride_coach_links') return {data:[...links.values()].filter(row=>row.coach===key)};
      if (table === 'stride_coach_schedules') return {data:schedules.filter(row=>row.coach===key||row.coach===pair?.coach)};
    }
    if (action === 'insert') {schedules.push({...body,coach:key});return {data:null};}
    if (action === 'delete') {links.delete(body);return {data:null};}
    if (table === 'stride_team_roster') return {data:[...links.values()].filter(row=>row.coach===key).map(row=>({
      ...row, schema_variant:snapshots.has(row.athlete_id) ? snapshots.get(row.athlete_id).snapshot.importGroup || 'general' : null
    }))};
    if (table === 'stride_linked_coach_name') return {data:profiles.get(pair?.coach)?.name || null};
    if (table === 'stride_enable_coach') {
      if (!body.p_confirm) return {error:{message:'Bevestig dat je trainer bent.'}};
      profiles.set(key,{name:body.p_name,pairing_code:'6158938BAFD4451387E5488D4FD7DF12'});
      return {data:null};
    }
    if (table === 'stride_disable_coach') {
      if ([...links.values()].some(row=>row.coach===key)||schedules.some(row=>row.coach===key)) {
        return {error:{message:'Je trainersrol heeft gekoppelde atleten of gepubliceerde schema’s.'}};
      }
      profiles.delete(key);
      return {data:null};
    }
    if (table === 'stride_join_coach') {
      const trainer=[...profiles].find(([name,profile])=>profile.pairing_code===body.p_code.replaceAll('-',''));
      if (!trainer) return {error:{message:'Deze koppelcode is ongeldig.'}};
      links.set(key,{athlete_id:key,athlete_name:body.p_name,coach:trainer[0]});
      return {data:null};
    }
    if (table === 'stride_save_snapshot') {
      const revision=(snapshots.get(key)?.revision||0)+1;
      snapshots.set(key,{snapshot:body.p_snapshot,revision});
      return {data:revision};
    }
    if (table === "stride_athlete_plan") {
      return {data:links.get(body.p_athlete)?.coach === key ?
        (snapshots.get(body.p_athlete)?.snapshot.trainings || []).map(({log, ...training}) => ({...training,completed:!!log})) : null};
    }
    if (table === "stride_team_feedback") {
      if (links.get(body.p_athlete)?.coach!==key) return {data:[]};
      return {data:(snapshots.get(body.p_athlete)?.snapshot.trainings||[]).filter(t=>t.log).map(training=>({training}))};
    }
    if (table === 'stride_team_races') return {data:[...links.values()].filter(link=>link.coach===key).flatMap(link=>
      (snapshots.get(link.athlete_id)?.snapshot.races||[]).map(meet=>({meet,athlete_name:link.athlete_name})))};
  };
}

async function setup(page, backend, id, url='/', timer=false) {
  await page.addInitScript(id=>window.mockUser=id,id);
  await page.exposeFunction('strideTestDb',(key,table,action,body)=>backend(key,table,action,body));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/+esm',route=>route.fulfill({
    contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},
    body:"export function createClient(){const session=window.mockUser?{user:{id:window.mockUser,email:window.mockUser+'@example.invalid'}}:null;const call=(table,action,body)=>window.strideTestDb(window.mockUser,table,action,body);return {auth:{onAuthStateChange(){},async getSession(){return {data:{session}}}},rpc:(name,args)=>call(name,'rpc',args),from(table){return {select(){return this},eq(){return this},maybeSingle(){return call(table,'read')},order(){return call(table,'read')},insert(body){return call(table,'insert',body)},delete(){return {eq(_,id){return call(table,'delete',id)}}}}}}}"
  }));
  const now=new Date('2027-01-05T10:00:00Z');
  if(timer)await page.clock.install({time:now});
  else await page.clock.setFixedTime(now);
  await page.goto(url);
  await expect(page.locator('[data-account-open]')).toBeEnabled();
}

test('trainer activation, publication, two linked athletes, feedback and team calendar', async ({page,context}) => {
  const backend = mockBackend();
  await setup(page,backend,'coach','/?trainer=1');
  const activate=page.locator('[data-team-form=activate]');
  await activate.locator('[name=name]').fill('Trainer Test');
  await expect(activate.locator('[name=confirm]')).not.toBeChecked();
  await activate.getByRole('button').click();
  await expect(activate).toBeVisible();
  await activate.locator('[name=confirm]').check();
  await activate.getByRole('button').click();
  const code=await page.locator('#stride-code').inputValue();

  const athlete=await context.newPage();
  const second=await context.newPage();
  const outsider=await context.newPage();
  async function link(target,id,name) {
    await setup(target,backend,id);
    await target.locator('[data-tab=team]:visible').first().click();
    const form=target.locator('[data-team-form=join]');
    await form.locator('[name=name]').fill(name);
    await form.locator('[name=code]').fill(code);
    await form.getByRole('button').click();
    await expect(target.getByRole('heading',{name:'Trainer Test'})).toBeVisible();
  }
  await link(athlete,'athlete','Atleet Eén');
  await link(second,'second','Atleet Twee');
  await setup(outsider,backend,'outsider');

  await page.locator('[data-tab=scheduleImport]:visible').first().click();
  await page.locator('summary').filter({hasText:'Of plak de tekst uit je schema'}).click();
  await page.locator('#scheduleText').fill('12 januari 2027 18:00 Baantraining\n3x200m op 70%\n3 min hp\n14 januari 2027 18:00 Tempotraining\n2x400m op 75%');
  await page.locator('[data-parse-text]').click();
  await expect(page.getByText('2 trainingen herkend',{exact:true})).toBeVisible();
  await page.locator('#publishSchedule [name=title]').fill('Januarischema');
  await page.locator('#publishSchedule button').click();
  await expect(page.getByText('Januarischema',{exact:true})).toBeVisible();
  for (const target of [athlete,second]) {
    await target.locator('[data-tab=scheduleImport]:visible').first().click();
    await expect(target.getByText('Januarischema',{exact:true})).toBeVisible();
    await target.getByRole('button',{name:'Zet in mijn planning'}).click();
    await expect(target.getByText('Staat in je planning')).toBeVisible();
    await target.locator('[data-tab=plan]:visible').first().click();
    await expect(target.locator('[data-log]')).toHaveCount(2);
  }
  await outsider.locator('[data-tab=scheduleImport]:visible').first().click();
  await expect(outsider.getByText('Januarischema',{exact:true})).toHaveCount(0);

  await athlete.locator('[data-log]').first().click();
  await athlete.locator('[name=experience][value=Goed]').check();
  await athlete.locator('#comment').fill('De laatste serie ging beter.');
  await athlete.locator('[data-log-set]').first().fill('28,5');
  await athlete.getByRole('button',{name:'Resultaten opslaan'}).click();
  await expect(athlete.locator('[data-account-status]')).toContainText('Gesynchroniseerd');

  async function enterMeet(target,name,event) {
    await target.locator('[data-tab=race]:visible').first().click();
    await target.locator('[data-team-action=new-meet]').click();
    const race=target.locator('[data-team-form=meet]');
    await race.locator('[name=date]').fill('2027-01-20');
    await race.locator('[name=name]').fill(name);
    await race.locator('[name=event]').fill(event);
    await race.getByRole('button',{name:'Opslaan'}).click();
    await expect(target.getByText(name,{exact:true})).toBeVisible();
    await expect(target.locator('[data-account-status]')).toContainText('Gesynchroniseerd');
  }
  await enterMeet(athlete,'Indoor A','400 m');
  await enterMeet(second,'Indoor B','800 m');
  await enterMeet(outsider,'Privéwedstrijd','60 m');
  await expect(second.getByText('Indoor A',{exact:true})).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2027-01-21T10:00:00Z'));
  await page.locator('[data-tab=team]:visible').first().click();
  await expect(page.locator('#stride-feedback-athlete option')).toHaveCount(2);
  await page.locator('#stride-feedback-athlete').selectOption({label:'Atleet Eén'});
  await page.getByRole('button',{name:'Dashboard van Atleet Eén'}).click();
  await page.locator("#ath-section-logs").click();
  await page.locator('#stride-athlete-dashboard summary').filter({hasText:/Baantraining.*Goed/}).click();
  await expect(page.getByText('De laatste serie ging beter.')).toBeVisible();
  await expect(page.getByText(/28,5 s/)).toBeVisible();
  await page.locator('#stride-feedback-athlete').selectOption({label:'Atleet Twee'});
  await page.locator("#ath-section-logs").click();
  await expect(page.getByText('Geen trainingsevaluaties in deze periode.')).toBeVisible();
  await page.locator('[data-tab=race]:visible').first().click();
  await expect(page.getByText('Atleet Eén · 400 m')).toBeVisible();
  await expect(page.getByText('Atleet Twee · 800 m')).toBeVisible();
  await expect(page.getByText('Privéwedstrijd',{exact:true})).toHaveCount(0);
  await expect(page.locator('[data-team-day="2027-01-20"] small')).toHaveText('2');
  await page.locator('[data-team-day="2027-01-20"]').click();
  await expect(page.getByRole('button',{name:'Hele maand'})).toBeVisible();

  await page.getByRole('link',{name:'Naar atletenapp'}).click();
  await expect(page.locator('[data-tab=core]:visible').first()).toBeVisible();
  await page.locator('[data-tab=team]:visible').first().click();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Trainersrol uitzetten'}).click();
  await expect(page.getByRole('status').filter({hasText:'Je trainersrol heeft gekoppelde atleten of gepubliceerde schema’s.'})).toBeVisible();
  await page.getByRole('link',{name:'Naar trainersapp'}).click();
  await expect(page.locator('#stride-code')).toHaveValue(code);
  await page.locator('[data-tab=race]:visible').first().click();
  await expect(page.getByText('Atleet Eén · 400 m')).toBeVisible();
  await expect(page.getByText('Atleet Twee · 800 m')).toBeVisible();

  await athlete.locator('[data-tab=team]:visible').first().click();
  await expect(athlete.getByRole('heading',{name:'Trainer Test'})).toBeVisible();
  athlete.once('dialog',dialog=>dialog.accept());
  await athlete.locator('[data-team-action=unlink]').click();
  await expect(athlete.locator('[data-team-form=join]')).toBeVisible();
  await page.locator('[data-team-action=refresh]').click();
  await expect(page.getByText('Atleet Eén · 400 m')).toHaveCount(0);
  await expect(page.getByText('Atleet Twee · 800 m')).toBeVisible();
});

test('eight unique exercises, rotation through all 54 and all timer phases', async ({page}) => {
  await setup(page,()=>({data:null}),null,'/',true);
  await page.locator('[data-tab=core]:visible').first().click();
  const items=page.locator('[data-core-exercise] strong');
  const seen=new Set();
  for(let i=0;i<30;i++){
    const names=await items.allTextContents();
    expect(names).toHaveLength(8);
    expect(new Set(names).size).toBe(8);
    names.forEach(name=>seen.add(name));
    if(i<29)await page.locator('[data-core-draw]').click();
  }
  expect(seen.size).toBe(54);
  await page.locator('[data-core-toggle]').click();
  await expect(page.locator('[data-core-time]')).toHaveText('00:40');
  await page.clock.fastForward(40000);
  await expect(page.locator('[data-core-phase]')).toHaveText('Rust · 1 van 8');
  await expect(page.locator('[data-core-time]')).toHaveText('00:20');
  await page.clock.fastForward(20000);
  await expect(page.locator('[data-core-phase]')).toHaveText('Actief · 2 van 8');
  await page.locator('[data-core-toggle]').click();
  await page.clock.fastForward(120000);
  await expect(page.locator('[data-core-phase]')).toHaveText('Actief · 2 van 8');
  await page.locator('[data-core-toggle]').click();
  await page.clock.fastForward(420000);
  await expect(page.locator('[data-core-phase]')).toHaveText('Klaar');
  await page.locator('[data-core-reset]').click();
  await expect(page.locator('[data-core-time]')).toHaveText('00:40');
});

test('new views fit narrow phones, tablets and desktop in dark system mode', async ({page}) => {
  await page.emulateMedia({colorScheme:'dark'});
  await setup(page,()=>({data:null}),null);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({width,height:900});
    for (const tab of ['team','scheduleImport','race','core','settings']) {
      if(await page.locator("#menu").isVisible())await page.locator("#menu").click();
      await page.locator('[data-tab='+tab+']:visible').first().click();
      await expect(page.locator('#view h1')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
      if(await page.locator("#menu").isVisible())await page.locator("#menu").click();
    await page.locator('[data-tab=race]:visible').first().click();
    await page.locator('[data-team-action=new-meet]').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.locator('[data-team-action=cancel]').click();
  }
  expect(errors).toEqual([]);
});

test('planned races remain visible and can be completed without duplicates',async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('stride-two-v1',JSON.stringify({
    paces:{cols:[],rows:[]},weights:[],trainings:[
      {id:'old-race',name:'Bestaande indoorwedstrijd',date:'2027-01-21',start:'17:00',duration:90,type:'Wedstrijd',sets:[]},
      {id:'old-outdoor',name:'Bestaande outdoorwedstrijd',date:'2027-01-22',start:'17:00',duration:90,type:'Wedstrijd',sets:[{distance:400,reps:1}]}
    ]
  })));
  await setup(page,()=>({data:null}),null);
  await page.locator('[data-tab=race]:visible').first().click();
  await expect(page.getByText('Onderdeel nog niet ingevuld')).toBeVisible();
  await expect(page.getByText('400 m',{exact:true})).toBeVisible();
  await page.locator('[data-team-meet="training:old-race"]').click();
  await page.locator('[data-team-form=meet] [name=event]').fill('60 m');
  await page.locator('[data-team-form=meet]').getByRole('button',{name:'Opslaan'}).click();
  await expect(page.getByText('Bestaande indoorwedstrijd',{exact:true})).toHaveCount(1);
  await expect(page.getByText('60 m',{exact:true})).toBeVisible();
  await page.locator('[data-tab=plan]:visible').first().click();
  await page.locator('[data-edit="old-race"]').click();
  await page.locator('#tdate').fill('2027-01-24');
  await page.locator('#tstart').fill('15:00');
  await page.locator('#trainingForm button[type=submit]').click();
  await page.locator('[data-tab=race]:visible').first().click();
  await page.locator('[data-team-meet="training:old-race"]').click();
  const form=page.locator('[data-team-form=meet]');
  await expect(form.locator('[name=date]')).toHaveValue('2027-01-24');
  await expect(form.locator('[name=time]')).toHaveValue('15:00');
  await expect(form.locator('[name=event]')).toHaveValue('60 m');
  await form.locator('[name=date]').fill('2027-01-25');
  await form.getByRole('button',{name:'Opslaan'}).click();
  await page.locator('[data-tab=plan]:visible').first().click();
  await page.locator('[data-edit="old-race"]').click();
  await expect(page.locator('#tdate')).toHaveValue('2027-01-25');
});

test('accidental trainer activation can be reversed and the account can pair as an athlete',async ({page})=>{
  const backend=mockBackend();
  const code='6158938BAFD4451387E5488D4FD7DF12';
  await setup(page,backend,'accidental','/?trainer=1');
  const activate=page.locator('[data-team-form=activate]');
  await activate.locator('[name=name]').fill('Per ongeluk trainer');
  await activate.locator('[name=confirm]').check();
  await activate.getByRole('button').click();
  await expect(page.locator('#stride-code')).toBeVisible();
  await page.getByRole('link',{name:'Naar atletenapp'}).click();
  await expect(page.locator('[data-account-label]')).toHaveText('accidental@example.invalid');
  await expect(page.locator('#newTop')).toBeVisible();
  await page.setViewportSize({width:320,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.locator('#newTop').click();
  await page.locator('#tname').fill('Mijn eigen training');
  await page.locator('#trainingForm button[type=submit]').click();
  await expect(page.locator('[data-account-status]')).toContainText('Gesynchroniseerd');
  await page.reload();
  await expect(page.locator('[data-tab=core]:visible').first()).toBeVisible();
      if(await page.locator("#menu").isVisible())await page.locator("#menu").click();
  await page.locator('[data-tab=team]:visible').first().click();
  const disable=page.getByRole('button',{name:'Trainersrol uitzetten'});
  page.once('dialog',dialog=>dialog.dismiss());
  await disable.click();
  await expect(disable).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await disable.click();
  const form=page.locator('[data-team-form=join]');
  await expect(form).toBeVisible();
  await expect(page.getByRole('link',{name:'Naar trainersapp'})).toBeHidden();

  backend('other-coach','stride_enable_coach','rpc',{p_name:'Mijn nieuwe trainer',p_confirm:true});
  await form.locator('[name=name]').fill('Atleet Test');
  await form.locator('[name=code]').fill(code);
  await form.getByRole('button').click();
  await expect(page.getByRole('heading',{name:'Mijn nieuwe trainer'})).toBeVisible();
  await page.locator('[data-tab=plan]:visible').first().click();
  await expect(page.getByText('Mijn eigen training',{exact:true})).toBeVisible();
});

test('trainer keeps both source strength days and U18/U20 athletes receive Friday on Thursday', async ({page,context}) => {
  const backend = mockBackend();
  backend('coach','stride_enable_coach','rpc',{p_name:'Trainer Test',p_confirm:true});
  await setup(page,backend,'coach','/?trainer=1');
  const code = await page.locator('#stride-code').inputValue();
  await page.locator('[data-tab=scheduleImport]:visible').first().click();
  await page.locator('[data-variant=u20]').click();
  await page.locator('summary').filter({hasText:'Of plak de tekst uit je schema'}).click();
  await page.locator('#scheduleText').fill('2027-01-12 Kracht A\nSquat | 3x5\n2027-01-15 Kracht B\nDeadlift | 3x5');
  await page.locator('[data-parse-text]').click();
  await expect(page.locator('.import-preview')).toHaveCount(2);
  await page.locator('#publishSchedule [name=title]').fill('Krachtweek');
  await page.locator('#publishSchedule button').click();
  await expect(page.getByText('Krachtweek',{exact:true})).toBeVisible();

  const athlete = await context.newPage();
  await setup(athlete,backend,'athlete');
  await athlete.locator('[data-tab=team]:visible').first().click();
  const join = athlete.locator('[data-team-form=join]');
  await join.locator('[name=name]').fill('Atleet Test');
  await join.locator('[name=code]').fill(code);
  await join.getByRole('button').click();
  await expect(athlete.getByRole('heading',{name:'Trainer Test'})).toBeVisible();
  await athlete.locator('[data-tab=scheduleImport]:visible').first().click();
  await athlete.locator('[data-variant=u20]').click();
  await expect(athlete.getByText('1 training · 14 jan 2027',{exact:true})).toBeVisible();
  await athlete.getByRole('button',{name:'Zet in mijn planning'}).click();
  await expect(athlete.getByText('Staat in je planning',{exact:true})).toBeVisible();
  await athlete.locator('[data-tab=plan]:visible').first().click();
  await expect(athlete.getByRole('heading',{name:'Kracht A'})).toHaveCount(0);
  await expect(athlete.getByRole('heading',{name:'Kracht B'})).toBeVisible();
  await expect(athlete.getByRole('heading',{name:'do 14 jan 2027'})).toBeVisible();
});

test('choosing U18/U20 updates an existing signed-in plan immediately',async ({page})=>{
  const backend=mockBackend();
  const training=(id,name,date,log=null)=>({
    id,name,date,type:'Kracht',start:'',duration:60,sets:[],strength:[],log
  });
  backend('athlete','stride_save_snapshot','rpc',{p_snapshot:{
    paces:{cols:[],rows:[]},weights:[],importGroup:'u20',trainings:[
      training('tue','Kracht dinsdag','2027-01-12'),
      training('fri','Kracht vrijdag','2027-01-15'),
      training('logged','Afgeronde krachttraining','2027-01-05',{feeling:'Goed',times:[]})
    ]
  }});
  await setup(page,backend,'athlete');
  await page.locator('[data-tab=scheduleImport]:visible').first().click();
  const youth=page.locator('[data-variant=u20]');
  await expect(youth).toHaveAttribute('aria-pressed','true');
  await youth.click();
  await expect(page.locator('#variantStatus')).toContainText('Planning aangepast naar U18/U20');
  await page.locator('[data-tab=plan]:visible').first().click();
  await expect(page.getByRole('heading',{name:'Kracht dinsdag'})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'do 14 jan 2027'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Afgeronde krachttraining'})).toBeVisible();
  await expect.poll(()=>backend('athlete','stride_user_data','read').data.snapshot.trainings.find(t=>t.id==='fri').date).toBe('2027-01-14');

  await page.reload();
  await page.locator('[data-tab=plan]:visible').first().click();
  await expect(page.getByRole('heading',{name:'do 14 jan 2027'})).toBeVisible();
  await page.locator('[data-tab=scheduleImport]:visible').first().click();
  await page.locator('[data-variant=general]').click();
  await page.locator('[data-tab=plan]:visible').first().click();
  await expect(page.getByRole('heading',{name:'Kracht dinsdag'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'vr 15 jan 2027'})).toBeVisible();
});

test('own published planning, independent filters and read-only linked athlete perspective', async ({page}) => {
  const backend = mockBackend();
  const training = (id,name,date) => ({id,name,date,type:'Baan',start:'18:00',sets:[{distance:200,reps:3}]});
  const today = training('a','Vandaag op de baan','2027-01-05');
  const yesterday = training('past','Gisteren op de baan','2027-01-04');
  const tomorrow = training('b','Morgen op de baan','2027-01-06');
  const privateTraining = training('private','Planning van een andere atleet','2027-01-05');
  backend('coach','stride_enable_coach','rpc',{p_name:'Trainer Test',p_confirm:true});
  const code = backend('coach','stride_coaches','read').data.pairing_code;
  backend('athlete','stride_join_coach','rpc',{p_name:'Atleet Test',p_code:code});
  backend('coach','stride_coach_schedules','insert',{id:'own',title:'Eigen upload',trainings:[yesterday,today,tomorrow]});
  backend('another-coach','stride_coach_schedules','insert',{id:'other',title:'Andere upload',trainings:[privateTraining]});
  const snapshot = {paces:{cols:[],rows:[]},trainings:[yesterday,today,tomorrow]};
  backend('athlete','stride_save_snapshot','rpc',{p_snapshot:snapshot});
  await setup(page,backend,'coach','/?trainer=1');
  const group = page.locator('#stride-group-training');
  const athlete = page.locator('#stride-athlete-dashboard');
  const own = group.getByText('Morgen op de baan',{exact:true});
  const personal = athlete.getByText('Morgen op de baan',{exact:true});
  await expect(own).toBeVisible();
  await expect(personal).toBeVisible();
  await expect(group.getByText(/Eigen upload/).first()).toBeVisible();
  await expect(page.getByText('Planning van een andere atleet')).toHaveCount(0);
  await expect(page.locator('.team-list').getByText('Senioren',{exact:true})).toBeVisible();
  await group.getByRole('button',{name:'Vanaf vandaag',exact:true}).click();
  await expect(group.getByText('Gisteren op de baan')).toHaveCount(0);
  await expect(group.getByText('Vandaag op de baan')).toBeVisible();
  await expect(own).toBeVisible();
  await group.getByRole('button',{name:'Vandaag',exact:true}).click();
  await expect(own).toHaveCount(0);
  await expect(personal).toBeVisible();
  await athlete.getByRole('button',{name:'Vandaag',exact:true}).click();
  await expect(personal).toHaveCount(0);
  await athlete.getByRole('button',{name:'Altijd',exact:true}).click();
  await expect(personal).toBeVisible();
  await athlete.getByRole('button',{name:'Bekijk als atleet'}).click();
  await expect(page.getByText('Atleetperspectief · alleen-lezen')).toBeVisible();
  const preview = page.locator('#view');
  await expect(preview.getByText('Vandaag op de baan',{exact:true})).toBeVisible();
  await expect(preview.getByText('Morgen op de baan',{exact:true})).toHaveCount(0);
  await expect(preview.locator('form, [data-edit], [data-log], [data-add], [data-team-import]')).toHaveCount(0);
  await preview.getByRole('button',{name:'Altijd',exact:true}).click();
  await expect(preview.getByText('Morgen op de baan',{exact:true})).toBeVisible();
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await preview.getByRole('button',{name:'Terug naar trainer'}).click();
  await expect(athlete.getByRole('heading',{name:'Dashboard van Atleet Test'})).toBeVisible();
  await expect(group.getByRole('button',{name:'Vandaag',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(personal).toBeVisible();
  await athlete.getByRole('button',{name:'Bekijk als atleet'}).click();
  await expect(preview.getByText('Vandaag op de baan',{exact:true})).toBeVisible();
  backend('athlete','stride_coach_links','delete','athlete');
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(preview.getByText('Atleetperspectief · alleen-lezen')).toHaveCount(0);
  await expect(athlete.getByText('Er zijn nog geen atleten gekoppeld.')).toBeVisible();
  expect(backend('athlete','stride_user_data','read').data.snapshot).toEqual(snapshot);
});

test('maartafkortingen, ongeldige datum en twee trainingen op dezelfde dag',async ({page})=>{
  const training={id:'duur',name:'Duurloop',type:'Duurloop',date:'2027-03-02',start:'09:00',sets:[],strength:[],duration:60};
  await page.addInitScript(training=>localStorage.setItem('stride-two-v1',JSON.stringify({
    paces:{cols:[],rows:[]},weights:[],trainings:[training]
  })),training);
  await setup(page,()=>({data:null}),null);
  await page.locator('[data-tab=scheduleImport]:visible').first().click();
  const raw=['1 mrt Sprint','3x200m','31 februari','4x800m','2 mrt. Fiets','Rustig fietsen'].join('\n');
  async function preview(){
    await page.getByText('Of plak de tekst uit je schema',{exact:true}).click();
    await page.locator('#scheduleText').fill(raw);
    await page.locator('[data-parse-text]').click();
  }
  await preview();
  await expect(page.getByText(/Datum niet herkend: 31 februari/)).toBeVisible();
  const choices=page.locator('[data-import-choice]');
  await expect(choices).toHaveCount(2);
  await expect(choices.nth(1)).not.toBeChecked();
  await expect(page.getByText(/Mogelijke overlap met Duurloop/)).toBeVisible();
  await choices.nth(1).check();
  await page.locator('[data-commit-schedule]').first().click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-two-v1')).trainings);
  expect(saved.map(t=>[t.name,t.date])).toEqual([['Duurloop','2027-03-02'],['Sprint','2027-03-01'],['Fiets','2027-03-02']]);
  expect(saved[1].notes).not.toContain('800m');
  await preview();
  await expect(choices.nth(0)).toBeDisabled();
  await expect(choices.nth(1)).toBeDisabled();
});

test('periode voor groepsevaluaties blijft onafhankelijk van de trainingsplanning',async ({page})=>{
  const backend=mockBackend();
  backend('coach','stride_enable_coach','rpc',{p_name:'Trainer',p_confirm:true});
  const code=backend('coach','stride_coaches','read').data.pairing_code;
  backend('atleet','stride_join_coach','rpc',{p_name:'Atleet',p_code:code});
  const trainings=['2027-01-04','2026-12-10','2026-09-10'].map(date=>({id:date,date,name:'Looptraining',type:'Baantraining',sets:[],log:{feeling:'Goed',times:[]}}));
  backend('atleet','stride_save_snapshot','rpc',{p_snapshot:{trainings}});
  await setup(page,backend,'coach','/?trainer=1');
  const overview=page.locator('.card').filter({has:page.getByRole('heading',{name:'Groepsoverzicht'})});
  await expect(overview).toContainText('2 geëvalueerd');
  const today=page.locator('#stride-group-training').getByRole('button',{name:'Vandaag',exact:true});
  await today.click();
  await expect(overview).toContainText('2 geëvalueerd');
  await page.locator('#stride-dashboard-period').selectOption('7');
  await expect(overview).toContainText('1 geëvalueerd');
  await expect(today).toHaveAttribute('aria-pressed','true');
});

test('athlete quote is acknowledged across devices and excluded from trainer mode', async ({page,browser}) => {
  const backend = mockBackend(), pending = new Set(['athlete','second']);
  function quoteBackend(user, table, action, body) {
    if (table !== 'stride_athlete_quote_dec04') return backend(user,table,action,body);
    if (body.acknowledge) pending.delete(user);
    return {data:pending.has(user)};
  }
  await setup(page,quoteBackend,'athlete');
  const dialog = page.getByRole('dialog',{name:'Quote van de dag'});
  await expect(dialog).toContainText('Geloof in jezelf. Een aardappel heeft ook geen ogen en weet ook niet waar hij naartoe gaat.');
  await dialog.getByRole('button',{name:'Begrepen'}).click();
  await expect(dialog).toHaveCount(0);
  expect(pending.has('athlete')).toBe(false);
  const device = await browser.newContext({baseURL:new URL(page.url()).origin});
  try {
    const other = await device.newPage();
    await setup(other,quoteBackend,'athlete');
    await expect(other.getByRole('dialog',{name:'Quote van de dag'})).toHaveCount(0);
    const trainer = await device.newPage();
    await setup(trainer,quoteBackend,'second','/?trainer=1');
    await expect(trainer.getByRole('heading',{name:'Trainersaccount activeren'})).toBeVisible();
    await expect(other.getByRole('dialog',{name:'Quote van de dag'})).toHaveCount(0);
    await expect(trainer.getByRole('dialog',{name:'Quote van de dag'})).toHaveCount(0);
    expect(pending.has('second')).toBe(true);
  } finally { await device.close(); }
});

test('atleet kan elke nieuwe schema-upload één keer negeren of direct plannen', async ({page}) => {
  const backend = mockBackend(), queue = [];
  const training = {name:'Nieuwe sprinttraining',type:'Baan',date:'2027-01-06',start:'18:00',duration:60,sets:[],strength:[]};
  const source = (key,table,action,body) => table === 'stride_claim_schedule_notice'
    ? {data:queue.shift() || null} : backend(key,table,action,body);
  await setup(page,source,'athlete');
  queue.push({id:'first',title:'Eerste upload',trainings:[training]},
    {id:'second',title:'Tweede upload',trainings:[training]});
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  const popup = page.getByRole('dialog',{name:'Nieuw schema van je trainer'});
  await expect(popup).toContainText('Eerste upload');
  await popup.getByRole('button',{name:'Negeren'}).click();
  await expect(popup).toContainText('Tweede upload');
  await popup.getByRole('button',{name:'Direct toevoegen aan planning'}).click();
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Nieuwe sprinttraining'})).toBeVisible();
  await page.reload();
  await page.locator('[data-tab="plan"]:visible').first().click();
  await expect(page.getByRole('heading',{name:'Nieuwe sprinttraining'})).toHaveCount(1);
  await expect(popup).toHaveCount(0);
});

test('concept, maand, tijden, logboek en samenvoegen',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{if(!localStorage.getItem('stride-two-v1'))localStorage.setItem('stride-two-v1',JSON.stringify({paces:{rows:[],cols:[]},trainings:[{id:'one',date:'2027-01-05',start:'17:00',duration:60,name:'Sprint',type:'Baan',sets:[{distance:200,reps:2,manual:'30'}]}],weights:[],notified:[]}))})
 await setup(page,()=>({data:null}),null)
 await page.locator('.month23 summary').click()
 await expect(page.locator('.days23 button')).toHaveCount(31)
 for(const width of [320,390,768,1280]){
  await page.setViewportSize({width,height:820})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
 await page.locator('[data-log=one]').first().click()
 await page.locator('#comment').fill('Voelde licht')
 await page.locator('[data-log-set]').first().fill('28,5')
 await page.locator('[data-log-set]').last().fill('29,5')
 await page.locator('[name=experience][value=Goed]').check()
 await page.keyboard.press('Escape')
 await page.reload()
 await page.locator('[data-log=one]').first().click()
 await expect(page.locator('#comment')).toHaveValue('Voelde licht')
 await page.locator('#logForm [type=submit]').click()
 await page.locator('[data-tab=log]:visible').first().click()
 await expect(page.locator('[data-logentry]')).toContainText('Gemiddeld 29,00 s')
 await page.locator('#findlog').fill('xxx')
 await expect(page.locator('[data-logentry]')).toBeHidden()
 expect(await page.evaluate(()=>{
 const base={trainings:[],weights:[],races:[]}
 const result=strideMerge(base,{...base,trainings:[{id:'a'}]},{...base,trainings:[{id:'b'}]})
 try{strideMerge(base,{...base,trainings:[{id:'a',n:1}]},{...base,trainings:[{id:'a',n:2}]})}catch{return result.trainings.length}
 })).toBe(2)
 expect(errors).toEqual([])
})

test('beheer en herstelpunten',async({page})=>{
 const source=mockBackend()
 const rpc={stride_usage_allowed:true,stride_admin_overview_v3:{days:[{date:'2027-01-01',active:2}],accounts:4,migration:{complete:2,total:4},active1:2,active7:3,active30:4,new30:1},stride_actions23:{sync:3},stride_admin_account_details:[],stride_usage_report:[{accounts:4}],stride_restore_points:[{revision:5,saved_at:new Date().toISOString()}]}
 await setup(page,(k,t,a,b)=>t in rpc?{data:rpc[t]}:source(k,t,a,b),'admin')
 await page.locator('#usageButton').click()
 await expect(page.locator('.health23')).toContainText('Overgestapt 2 van 4')
 await expect(page.locator('.health23')).toContainText('Synchronisatie 3')
 for(const width of [320,768,1280]){
 await page.setViewportSize({width,height:860})
 expect(await page.locator('#usageDialog').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
 }
 await page.keyboard.press('Escape')
 await page.locator('[data-account-open]').click()
 await page.locator('[data-restore23]').click()
 await expect(page.locator('[data-point23]')).toContainText('v5')
})

test('gerichte publicatie, ontvangst en wijziging',async({page})=>{
 const backend=mockBackend(),changes=[]
 backend('coach','stride_enable_coach','rpc',{p_name:'Trainer',p_confirm:true})
 backend('athlete','stride_join_coach','rpc',{p_name:'Testloper',p_code:'6158938BAFD4451387E5488D4FD7DF12'})
 await setup(page,(k,t,a,b)=>{
 if(t==='stride_schedule_receipts')return {data:[{name:'Testloper',status:'viewed'}]}
 if(t==='stride_actions23'&&b.op==='edit'){changes.push(b.payload);return {data:true}}
 return backend(k,t,a,b)
 },'coach','/?trainer=1')
 await page.locator('#stride-code').waitFor({state:'attached'})
 await page.locator('[data-tab=scheduleImport]:visible').first().click()
 await page.locator('summary').filter({hasText:'Of plak de tekst uit je schema'}).click()
 await page.locator('#scheduleText').fill('12 januari 2027 18:00 Baantraining\n3x200m op 70%')
 await page.locator('[data-parse-text]').click()
 await page.locator('#publishSchedule [name=title]').fill('Sprint')
 await page.locator('#target23').selectOption('some')
 await page.locator('[data-choose23]').check()
 await page.locator('#publishSchedule button').click()
 await page.locator('[data-receipt23]').click()
 expect(backend('coach','stride_coach_schedules','read').data[0].target_athletes).toEqual(['athlete'])
 await expect(page.locator('dialog[open]')).toContainText('Testloper · Bekeken')
 await page.keyboard.press('Escape')
 await page.locator('[data-edit23]').click()
 await page.locator('#edit23 [name=time]').fill('17:30')
 await page.locator('#edit23 button').click()
 await expect.poll(()=>changes[0]?.start).toBe('17:30')
})

test('instelbare coretraining, oefeningenuitleg en historie',async({page})=>{
 await setup(page,()=>({data:null}),null,'/',true)
 await page.locator('[data-tab=core]:visible').first().click()
 const name=await page.locator('[data-core-exercise] strong').nth(3).textContent()
 await page.locator('[data-explain23]').nth(3).click()
 await expect(page.locator('[data-guide-name]')).toContainText(name)
 await page.locator('[data-guide-close]').click()
 await page.getByText('Timer instellen',{exact:true}).click()
 const options=page.locator('#timer23 select')
 await options.nth(0).selectOption('20')
 await options.nth(1).selectOption('10')
 await options.nth(2).selectOption('2')
 await expect(page.locator('#round23')).toContainText('8 min')
 await page.locator('[data-core-toggle]').click()
 await page.clock.fastForward(240000)
 await expect(page.locator('#round23')).toContainText('2 / 2')
 await page.clock.fastForward(240000)
 await expect(page.locator('#history23')).toContainText(name)
 await page.reload()
 await page.locator('[data-tab=core]:visible').first().click()
 await expect(page.locator('#history23')).toContainText(name)
})

test('status overslaan en mobiele PR-kaarten',async({page})=>{
 await page.setViewportSize({width:320,height:820})
 await setup(page,()=>({data:null}),null)
 await page.locator('#newTop').click()
 await page.locator('#tname').fill('Mijn sessie')
 await page.locator('#trainingForm button[type=submit]').click()
 await page.locator('[data-log]').first().click()
 await page.locator('#outcome23').selectOption({label:'Overgeslagen'})
 await page.locator('#logForm [type=submit]').click()
 await expect(page.locator('.status23')).toHaveText('Overgeslagen')
 await page.locator('[data-tab=log]:visible').first().click()
 await page.locator('#byStatus').selectOption({label:'Afgerond'})
 await expect(page.locator('[data-logentry]')).toBeHidden()
 await page.locator('[data-tab=pace]:visible').first().click()
 await page.locator('[data-blank-paces]').click()
 await expect(page.locator('.pace23 tbody tr').first()).toHaveCSS('display','grid')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
 const input=page.locator('[data-pace-col="100%"]').first()
 await input.fill('1:02,5')
 await input.press('Tab')
 expect((await input.inputValue()).replace(',','.')).toBe('62.5')
})

test('favorieten beperken het overzicht, individuele feedback blijft beschikbaar',async({page})=>{
 const db=mockBackend(),sent=[]
 db('coach','stride_enable_coach','rpc',{p_name:'Trainer',p_confirm:true})
 const profile=db('coach','stride_coaches','read').data
 profile.favorite_feedback=true;profile.group_name='Kopgroep'
 for(const id of ['Sam','Kim']){
  db(id,'stride_join_coach','rpc',{p_name:id,p_code:profile.pairing_code})
  db(id,'stride_save_snapshot','rpc',{p_snapshot:{trainings:[{id,name:'Sprint '+id,date:'2027-01-05',start:'10:00',sets:[],log:{feeling:'Goed',times:[]}}]}})
 }
 await setup(page,(k,t,a,b)=>{
   if(t==='stride_fav_info')return {data:{ids:['Kim']}}
   if(t==='stride_actions23'&&b.op==='reply'){sent.push(b.payload);return {data:true}}
   return db(k,t,a,b)
 },'coach','/?trainer=1')
 await expect(page.locator('[data-favorite]').first()).toHaveAttribute('data-favorite','Kim')
 await page.locator('.feed23 summary').click()
 await expect(page.locator('[data-review23]')).toHaveCount(1)
 await page.locator('[data-dashboard-athlete=Sam]').click()
 await page.locator('#ath-section-logs').click()
 await page.locator('[data-feedback-id=Sam] summary').click()
 page.once('dialog',d=>d.accept('Mooi ritme'))
 await page.locator('[data-reply23=Sam]').click()
 await expect.poll(()=>sent).toEqual([{athlete:'Sam',training:'Sam',message:'Mooi ritme'}])
})

test('herstel na bevestiging en afgeschermde trainerreactie in logboek',async({page})=>{
 const db=mockBackend()
 const snapshot={paces:{cols:[],rows:[]},trainings:[{id:'one',date:'2027-01-05',start:'17:00',duration:60,name:'Herstelde training',type:'Baan',sets:[],log:{feeling:'Goed',times:[]}}]}
 const rpc={stride_restore_points:[{revision:5,saved_at:new Date().toISOString()}],stride_restore_snapshot:snapshot,stride_actions23:{one:'Doorzetten <script>'}}
 await setup(page,(k,t,a,b)=>t in rpc?{data:rpc[t]}:db(k,t,a,b),'runner')
 await page.locator('[data-account-open]').click()
 await page.locator('[data-restore23]').click()
 page.once('dialog',d=>d.accept())
 await page.locator('[data-point23]').click()
 await expect.poll(()=>db('runner','stride_user_data','read').data?.snapshot.trainings[0]?.name).toBe('Herstelde training')
 await page.keyboard.press('Escape')
 await page.locator('[data-tab=log]:visible').first().click()
 await expect(page.locator('.reply23')).toContainText('Doorzetten <script>')
 await expect(page.locator('.reply23 script')).toHaveCount(0)
})


test('compact houdt de vier sprintonderdelen gescheiden en onthoudt de keuze',async({page})=>{
 const labels=['Sprintheuvel stijl','Sprintheuvel','Bocht','Recht']
 await page.addInitScript(labels=>{
 const sets=[20,40,50,60,60,60].map((distance,i)=>({distance,reps:i===0||i>3?3:1,label:labels[[0,1,1,1,2,3][i]],pace:i?'80%':''}))
 localStorage.setItem('stride-two-v1',JSON.stringify({paces:{rows:[],cols:[]},trainings:[{id:'runs',date:'2027-01-05',start:'17:00',duration:60,name:'Sprint',type:'Baan',sets}],weights:[],notified:[]}))
 },labels)
 await setup(page,()=>({data:null}),null)
 await page.locator('[data-training-view=compact]').click()
 const rows=page.locator('.stride-run-row')
 await expect(rows).toHaveCount(4)
 for(let i=0;i<4;i++)await expect(rows.nth(i)).toContainText(labels[i])
 await expect(rows.nth(1)).toContainText('40–50–60 m')
 for(const width of [320,390,768,1440]){
 await page.setViewportSize({width,height:820})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
 await page.reload()
 await expect(rows).toHaveCount(4)
 await page.locator('[data-training-view=detailed]').click()
 await expect(rows).toHaveCount(0)
})
