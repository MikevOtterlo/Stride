const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  // Isolate frontend smoke tests from live user accounts and external services.
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/+esm', route => route.fulfill({
    contentType: 'application/javascript',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: 'export function createClient(){return {auth:{onAuthStateChange(){},async getSession(){return {data:{session:null},error:null}}}}}'
  }));
  await page.goto('/');
  await expect(page.locator('[data-account-open]')).toBeEnabled();
});

test('app starts and navigation works', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const tab of ['plan','scheduleImport','pace','log','settings','today']) {
    await page.locator('nav [data-tab="'+tab+'"]').click();
    await expect(page.locator('nav [data-tab="'+tab+'"]')).toHaveClass(/active/);
    await expect(page.locator('#view')).not.toBeEmpty();
  }
  expect(errors).toEqual([]);
});

test('account screens: login, register, password reset', async ({ page }) => {
  await page.locator('[data-account-open]').click();
  await expect(page.locator('#accountDialog')).toBeVisible();
  await expect(page.locator('#strideEmail')).toBeVisible();
  await expect(page.locator('#stridePassword')).toBeVisible();
  await page.locator('[data-auth-mode=register]').click();
  await expect(page.locator('[data-auth-submit]')).toHaveText('Registreren');
  await page.locator('[data-auth-mode=reset]').click();
  await expect(page.locator('#stridePassword')).toBeHidden();
  await expect(page.locator('[data-auth-submit]')).toHaveText('Stuur herstelmail');
  await page.locator('[data-auth-mode=login]').click();
  await expect(page.locator('#stridePassword')).toBeVisible();
  await page.locator('[data-auth-close]').click();
  await expect(page.locator('#accountDialog')).toBeHidden();
});

test('create and persist a local training', async ({ page }) => {
  await page.locator('#newTop').click();
  await page.locator('#tname').fill('Playwright testtraining');
  await page.locator('#trainingForm button[type=submit]').click();
  await expect(page.locator('#trainingDialog')).toBeHidden();
  await page.locator('[data-tab=plan]').click();
  await expect(page.locator('#view')).toContainText('Playwright testtraining');
  await page.reload();
  await expect(page.locator('[data-account-open]')).toBeEnabled();
  await page.locator('[data-tab=plan]').click();
  await expect(page.locator('#view')).toContainText('Playwright testtraining');
});

test('pace CSV import and automatic recalculation', async ({ page }) => {
  await page.locator('[data-tab=pace]').click();
  await page.locator('#csv').setInputFiles({name:'pace.csv',mimeType:'text/csv',buffer:Buffer.from('Afstand;100%;80%\n200;24;30\n')});
  const base=page.locator('[data-pace-col="100%"]');
  await expect(base).toHaveValue('24');
  await base.fill('28');
  await base.press('Tab');
  await expect(page.locator('[data-pace-col="80%"]')).toHaveValue(/^(35|35[.,]0+)$/);
});

test('no page-width overflow on main views', async ({ page }) => {
  for (const tab of ['today','plan','scheduleImport','pace','log','settings']) {
    await page.locator('[data-tab="'+tab+'"]').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+2)).toBe(true);
  }
});


test('Excel XLSX import with transposed percentages', async ({page})=>{
  await page.locator('[data-tab=pace]').click();
  const data=await page.evaluate(async ()=>{
    const zip=new JSZip();
    zip.file('xl/workbook.xml','<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Tempo" sheetId="1" r:id="rId1"/></sheets></workbook>');
    zip.file('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/></Relationships>');
    zip.file('xl/worksheets/sheet1.xml','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>%</t></is></c><c r="B1"><v>200</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>100%</t></is></c><c r="B2"><v>24</v></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>80%</t></is></c><c r="B3"><v>30</v></c></row></sheetData></worksheet>');
    return zip.generateAsync({type:'base64'});
  });
  await page.locator('#csv').setInputFiles({name:'tempo.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(data,'base64')});
  await expect(page.locator('[data-pace-col="100%"]')).toHaveValue(/^24([.,]0+)?$/);
  await expect(page.locator('[data-pace-col="80%"]')).toHaveValue(/^30([.,]0+)?$/);
});

test('weight records retain best repetitions and estimate 1RM',async ({page})=>{
  await page.locator('[data-tab=pace]').click();
  await page.locator('[data-table-view=weights]').click();
  await page.locator('.weight-entry-collapse summary').click();
  for(const reps of [6,4]){
    const row=page.locator('[data-weight-row="Box squat"]');
    await row.locator('[data-wfield=sets]').fill('3');
    await row.locator('[data-wfield=reps]').fill(String(reps));
    await row.locator('[data-wfield=kg]').fill('50');
    await page.locator('#weightsForm button[type=submit]').click();
    await expect(page.locator('[data-pr-exercise="Box squat"]')).toBeVisible();
  }
  const card=page.locator('[data-pr-exercise="Box squat"]');
  await expect(card.locator('[data-pr-record]')).toHaveCount(1);
  await expect(card.locator('[data-pr-record] td:nth-child(2) strong')).toHaveText('6');
  await expect(card.locator('.pr-max b')).toContainText('60');
  const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-online-v1')).weights);
  expect(records.filter(x=>x.exercise==='Box squat')).toHaveLength(2);
});

test('installation help closes when STRIDE is already open as an app', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value:true}));
  await page.reload();
  await expect(page.locator('[data-account-open]')).toBeEnabled();
  await page.locator('[data-tab=settings]').click();
  const install = page.locator('#view [data-install-app]');
  const dialog = page.locator('#installDialog');
  const currentUrl = page.url();

  await install.click();
  await expect(dialog).toContainText('STRIDE is al geopend als app op je beginscherm.');
  await dialog.getByRole('button').click();
  await expect(dialog).toBeHidden({timeout:1500});
  expect(page.url()).toBe(currentUrl);

  await install.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.locator('[data-tab=today]').click();
  await expect(page.locator('[data-tab=today]')).toHaveClass(/active/);
});

test('strength days follow the selected variant and can be restored in the planning', async ({page}) => {
  await page.locator('[data-tab=scheduleImport]').click();
  await page.locator('summary').filter({hasText:'Of plak de tekst uit je schema'}).click();
  await page.locator('#scheduleText').fill('2040-01-03 Krachttraining A\nSquat | 3x5\n2040-01-05 Baantraining\n3x200m op 70%\n2040-01-06 Krachttraining B\nDeadlift | 3x5');
  await page.locator('[data-parse-text]').click();
  const draft = name => page.locator('.import-preview').filter({hasText:name});
  await expect(draft('Krachttraining A')).toContainText('dinsdag');
  await expect(draft('Krachttraining B')).toContainText('vrijdag');
  await page.locator('[data-variant=u20]').click();
  await expect(draft('Krachttraining A')).toHaveCount(0);
  await expect(draft('Krachttraining B')).toContainText('donderdag');
  await expect(draft('Baantraining')).toContainText('donderdag');
  await page.locator('[data-commit-schedule]').first().click();

  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('stride-online-v1')).trainings
    .map(t=>[t.name,t.date,t.strengthGroup]));
  expect(await saved()).toEqual(expect.arrayContaining([
    ['Krachttraining A','2040-01-03','u20'],['Krachttraining B','2040-01-05','u20']
  ]));
  await page.locator('[data-tab=plan]').click();
  await expect(page.getByRole('heading',{name:'Krachttraining A'})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Krachttraining B'})).toBeVisible();

  await page.locator('[data-tab=scheduleImport]').click();
  await page.locator('[data-variant=general]').click();
  expect(await saved()).toEqual(expect.arrayContaining([
    ['Krachttraining A','2040-01-03','general'],['Krachttraining B','2040-01-06','general']
  ]));
  await page.locator('[data-tab=plan]').click();
  await expect(page.getByRole('heading',{name:'Krachttraining A'})).toBeVisible();
});

test('clearing one activity’s times keeps the log entry and strength results',async ({page})=>{
  const training={
    id:'mixed',name:'Sprint en kracht',date:'2027-01-05',start:'',duration:60,type:'Baantraining',
    sets:[{reps:2,distance:200}],strength:[{name:'Squat',sets:'2×3'}],
    log:{feeling:'Goed',times:[['27,5','28']],targets:['27'],strength:['Techniek ging goed'],comment:'Frisse benen'}
  };
  const other={...training,id:'other',name:'Andere training'};
  const weights=[{id:'set-1',exercise:'Squat',date:training.date,sets:2,reps:3,mode:'kg',kg:40,trainingId:training.id,exerciseIndex:0}];
  await page.evaluate(snapshot=>localStorage.setItem('stride-online-v1',JSON.stringify(snapshot)),{
    paces:{cols:[],rows:[]},trainings:[training,other],weights
  });
  await page.reload();
  await page.locator('[data-tab=log]').click();
  const entry=page.locator('article').filter({has:page.getByRole('heading',{name:training.name,exact:true})});
  const clear=entry.getByRole('button',{name:'Tijden wissen'});
  page.once('dialog',dialog=>dialog.dismiss());
  await clear.click();
  await expect(clear).toBeVisible();
  await entry.getByRole('button',{name:'Aanpassen'}).click();
  const dialog=page.locator('#logDialog');
  const dialogClear=dialog.getByRole('button',{name:'Tijden wissen'});
  await expect(dialogClear).toBeEnabled();
  page.once('dialog',popup=>popup.accept());
  await dialogClear.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('status')).toHaveText('Opgeslagen tijden gewist.');
  await expect(dialogClear).toBeDisabled();
  await expect(dialog.locator('[data-log-set]').first()).toHaveValue('');
  await expect(dialog.locator('#comment')).toHaveValue('Frisse benen');
  await dialog.getByRole('button',{name:'Annuleren'}).click();
  await expect(clear).toBeDisabled();
  await expect(entry).toContainText('Frisse benen');
  await expect(entry).toContainText('40 kg');
  await expect(entry).toContainText('Doel: 27 s');

  await page.reload();
  await page.locator('[data-tab=log]').click();
  await expect(clear).toBeDisabled();
  await entry.getByRole('button',{name:'Aanpassen'}).click();
  await expect(page.locator('[data-log-set]').first()).toHaveValue('');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('stride-online-v1')));
  expect(saved.trainings).toEqual([{...training,log:{...training.log,times:[]}},other]);
  expect(saved.weights).toEqual(weights);
});


test('compact view groups matching intervals, keeps the full workout and remembers the selection',async ({page})=>{
  const date=await page.evaluate(()=>{
    const now=new Date();
    return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  });
  const workout=[200,150,150,200];
  const sets=[1,2].flatMap(series=>workout.map((distance,i)=>({
    reps:1,distance,pace:'70%',kind:'run',label:'Serie '+series+' · loop '+(i+1),
    rest:i<3?'3 min herhalingspauze':series===1?'6 min seriepauze':''
  })));
  await page.evaluate(({date,sets})=>{
    localStorage.setItem('stride-online-v1',JSON.stringify({
      paces:{cols:['70%'],rows:[{distance:200,values:{'70%':'33,57'}},{distance:150,values:{'70%':'24,86'}}]},
      trainings:[
        {id:'intervals',name:'Baantraining',date,start:'',duration:60,type:'Baantraining',sets,notes:'Zelfstandig warmlopen'},
        {id:'varied',name:'Wisselende series',date,start:'',duration:60,type:'Baantraining',sets:sets.map((set,i)=> i===4?{...set,manual:'30'}:set)},
        {id:'lift',name:'Krachttraining',date,start:'',duration:60,type:'Kracht',sets:[],strength:[{name:'Squat',sets:'3 × 5'}]}
      ],
      weights:[]
    }));
  },{date,sets});
  await page.reload();
  await expect(page.locator('[data-account-open]')).toBeEnabled();

  const toggle=page.getByRole('group',{name:'Trainingsweergave'});
  const compact=toggle.getByRole('button',{name:'Compact'});
  const detailed=toggle.getByRole('button',{name:'Uitgebreid'});
  const card=name=>page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
  const intervals=card('Baantraining');
  await page.locator('[data-tab=plan]').click();
  await expect(detailed).toHaveAttribute('aria-pressed','true');
  await expect(intervals.locator('.set')).toHaveCount(8);
  await compact.click();
  await expect(intervals.getByRole('heading',{name:'2 × (200–150–150–200 m)'})).toBeVisible();
  for(const time of ['33,57 s','24,86 s']){
    await expect(intervals.locator('.compact-series dd').filter({hasText:time})).toHaveCount(1);
  }
  await expect(intervals.locator('.compact-pauses')).toHaveText('3 min herhalingspauze6 min seriepauze');
  await expect(card('Wisselende series').locator('.compact-series')).toHaveCount(2);
  await expect(card('Krachttraining').getByText('Squat')).toBeVisible();
  await expect(intervals.getByText('Zelfstandig warmlopen')).toBeHidden();
  await intervals.getByText('Bekijk alle herhalingen').click();
  await expect(intervals.getByText('Zelfstandig warmlopen')).toBeVisible();
  await expect(intervals.locator('.set').last()).toBeVisible();

  await page.emulateMedia({colorScheme:'dark'});
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.reload();
  await expect(compact).toHaveAttribute('aria-pressed','true');
  await expect(intervals.getByRole('heading',{name:'2 × (200–150–150–200 m)'})).toBeVisible();
  await detailed.click();
  await expect(intervals.locator('.compact-series')).toHaveCount(0);
  await expect(intervals.locator('.set')).toHaveCount(8);
});

test('Deel app copies the production link', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('[data-tab=settings]').click();
  await expect(page.getByRole('button', { name: 'Kopieer link', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Deel app', exact: true }).click();
  await expect(page.locator('#shareStatus')).toHaveText('Link gekopieerd.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://mikevotterlo.github.io/Stride/');
});
